import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, readDecision, registrarRoute } from "../../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

/** The Registrar gives the items to the borrower: one loan per item. */
async function handOver(tx, current, userId) {
  if (current.status !== "APPROVED") throw new HttpError(409, "Only approved requests can be handed over.");
  if (current.dueAt <= new Date()) throw new HttpError(409, "The return time for this request has already passed.");

  for (const item of current.items) {
    await tx.$queryRaw`SELECT id FROM resources WHERE id = ${item.resourceId} FOR UPDATE`;
    const resource = await tx.resource.findUnique({ where: { id: item.resourceId } });
    if (resource.status !== "AVAILABLE") {
      throw new HttpError(409, `${resource.name} is not in stock (${resource.status.toLowerCase()}).`);
    }
    // Handing over early must not take an item someone else has booked before then.
    const earlier = await tx.resourceRequestItem.findFirst({
      where: {
        resourceId: item.resourceId,
        resourceRequestId: { not: current.id },
        resourceRequest: { status: "APPROVED", requestedFrom: { lt: current.dueAt }, dueAt: { gt: new Date() } },
      },
    });
    if (earlier) throw new HttpError(409, `${resource.name} is booked by someone else before this time.`);

    await tx.resourceLoan.create({
      data: {
        resourceRequestItemId: item.id,
        resourceId: item.resourceId,
        borrowerId: current.requesterId,
        issuedById: userId,
        dueAt: current.dueAt,
      },
    });
    await tx.resource.update({ where: { id: item.resourceId }, data: { status: "BORROWED" } });
  }

  await tx.resourceRequest.update({ where: { id: current.id }, data: { status: "FULFILLED" } });
  await tx.notification.create({
    data: {
      userId: current.requesterId,
      type: "INFO",
      title: "Equipment handed over",
      message: `You received the equipment for "${current.purpose}". Please return it on time.`,
    },
  });
  return { ok: true };
}

export const POST = registrarRoute(async ({ request, params, userId }) => {
  const id = parseId(params.id);
  const { action, note } = await readDecision(request);
  if (!["approve", "reject", "handover"].includes(action)) throw new HttpError(400, "Unknown action.");
  if (action === "reject" && !note) throw new HttpError(400, "Please give a reason.");

  return prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM resource_requests WHERE id = ${id} FOR UPDATE`;
      const current = await tx.resourceRequest.findUnique({
        where: { id },
        include: { items: { include: { resource: true }, orderBy: { resourceId: "asc" } } },
      });
      if (!current) throw new HttpError(404, "Request not found.");

      if (action === "handover") return handOver(tx, current, userId);
      if (current.status !== "PENDING") throw new HttpError(409, "Already decided. Refresh the page.");

      if (action === "approve") {
        if (current.items.length === 0) throw new HttpError(409, "This request has no items.");

        for (const { resource, resourceId } of current.items) {
          // Lock each item so it cannot be approved for two people at once.
          await tx.$queryRaw`SELECT id FROM resources WHERE id = ${resourceId} FOR UPDATE`;
          if (["MAINTENANCE", "LOST", "RETIRED"].includes(resource.status)) {
            throw new HttpError(409, `${resource.name} is not available.`);
          }
          const clash = await tx.resourceRequestItem.findFirst({
            where: {
              resourceId,
              resourceRequestId: { not: id },
              resourceRequest: {
                status: { in: ["APPROVED", "PARTIALLY_FULFILLED", "FULFILLED"] },
                requestedFrom: { lt: current.dueAt },
                dueAt: { gt: current.requestedFrom },
              },
              // An item that has already been returned is free again.
              loans: { none: { status: "RETURNED" } },
            },
          });
          if (clash) throw new HttpError(409, `${resource.name} is already booked for that time.`);
        }
        await tx.resourceRequestItem.updateMany({
          where: { resourceRequestId: id },
          data: { assignedAt: new Date() },
        });
      }

      const status = action === "approve" ? "APPROVED" : "REJECTED";
      await tx.resourceRequest.update({
        where: { id },
        data: { status, reviewedById: userId, reviewedAt: new Date(), reviewNote: note || null },
      });
      await tx.notification.create({
        data: {
          userId: current.requesterId,
          type: action === "approve" ? "SUCCESS" : "WARNING",
          title: `Equipment request ${status.toLowerCase()}`,
          message:
            action === "approve"
              ? `Your equipment request "${current.purpose}" is approved.`
              : `Your equipment request "${current.purpose}" was rejected: ${note}`,
        },
      });
      return { ok: true };
    },
    { maxWait: 5_000, timeout: 15_000 },
  );
});
