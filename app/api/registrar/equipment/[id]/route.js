import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, readDecision, registrarRoute } from "../../../../../lib/registrar/api.js";
import { groupName } from "../../../../../lib/registrar/equipment.js";

export const dynamic = "force-dynamic";

const OUT_OF_SERVICE = ["MAINTENANCE", "LOST", "RETIRED"];

/** Reserve one unit per item, so the available count goes down. */
async function reserve(tx, current) {
  if (current.items.length === 0) throw new HttpError(409, "This request has no items.");
  if (current.dueAt <= new Date()) throw new HttpError(409, "The return time for this request has already passed.");

  for (const item of current.items) {
    const name = groupName(item.resource.name);
    // Lock every unit of this equipment, so two approvals cannot take the same one.
    await tx.$queryRaw`SELECT id FROM resources WHERE name = ${name} OR name LIKE ${`${name} %`} ORDER BY id FOR UPDATE`;
    const matches = await tx.resource.findMany({
      where: { name: { startsWith: name }, status: "AVAILABLE" },
      orderBy: { assetTag: "asc" },
    });
    const free = matches.filter((r) => groupName(r.name) === name);
    const unit = free.find((r) => r.id === item.resourceId) ?? free[0];
    if (!unit) throw new HttpError(409, `Not enough ${name} available.`);

    await tx.resource.update({ where: { id: unit.id }, data: { status: "RESERVED" } });
    await tx.resourceRequestItem.update({ where: { id: item.id }, data: { resourceId: unit.id, assignedAt: new Date() } });
  }
}

/** Free the units of an approved request that was never collected. */
async function release(tx, current) {
  await tx.resource.updateMany({
    where: { id: { in: current.items.map((item) => item.resourceId) }, status: "RESERVED" },
    data: { status: "AVAILABLE" },
  });
}

/** The Registrar gives the items to the borrower: one loan per item. */
async function handOver(tx, current, userId) {
  if (current.status !== "APPROVED") throw new HttpError(409, "Only approved requests can be handed over.");
  if (current.dueAt <= new Date()) throw new HttpError(409, "The return time for this request has already passed.");

  for (const item of current.items) {
    await tx.$queryRaw`SELECT id FROM resources WHERE id = ${item.resourceId} FOR UPDATE`;
    const resource = await tx.resource.findUnique({ where: { id: item.resourceId } });
    if (OUT_OF_SERVICE.includes(resource.status) || resource.status === "BORROWED") {
      throw new HttpError(409, `${resource.name} is not in stock (${resource.status.toLowerCase()}).`);
    }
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
  if (!["approve", "reject", "cancel", "handover"].includes(action)) throw new HttpError(400, "Unknown action.");
  if ((action === "reject" || action === "cancel") && !note) throw new HttpError(400, "Please give a reason.");

  return prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM resource_requests WHERE id = ${id} FOR UPDATE`;
      const current = await tx.resourceRequest.findUnique({
        where: { id },
        include: { items: { include: { resource: true }, orderBy: [{ resource: { name: "asc" } }, { id: "asc" }] } },
      });
      if (!current) throw new HttpError(404, "Request not found.");

      if (action === "handover") return handOver(tx, current, userId);

      const needed = action === "cancel" ? "APPROVED" : "PENDING";
      if (current.status !== needed) throw new HttpError(409, "This request has already moved on. Refresh the page.");
      if (action === "approve") await reserve(tx, current);
      if (action === "cancel") await release(tx, current);

      const status = { approve: "APPROVED", reject: "REJECTED", cancel: "CANCELLED" }[action];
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
              : `Your equipment request "${current.purpose}" was ${status.toLowerCase()}: ${note}`,
        },
      });
      return { ok: true };
    },
    { maxWait: 5_000, timeout: 20_000 },
  );
});
