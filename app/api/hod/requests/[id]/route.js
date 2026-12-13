import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, readDecision, roleRoute } from "../../../../../lib/registrar/api.js";
import { WITH_HOD, WITH_REGISTRAR } from "../../../../../lib/registrar/status.js";

export const dynamic = "force-dynamic";

// The HOD decides before allocation. Allocated bookings belong to the Registrar.
const ACTIONS = {
  approve: { from: WITH_HOD, to: "PENDING_REGISTRAR", title: "approved by the HOD", text: "approved by the HOD and sent to the Registrar" },
  reject: { from: WITH_HOD, to: "REJECTED_HOD", title: "rejected by the HOD", text: "rejected by the HOD" },
  cancel: { from: [...WITH_HOD, ...WITH_REGISTRAR], to: "CANCELLED", title: "cancelled by the HOD", text: "cancelled by the HOD" },
};

export const POST = roleRoute(["HOD"], async ({ request, params, userId }) => {
  const id = parseId(params.id);
  const { action, note } = await readDecision(request);
  if (!Object.hasOwn(ACTIONS, action)) throw new HttpError(400, "Unknown action.");
  if (action !== "approve" && !note) throw new HttpError(400, "Please give a reason.");
  const { from, to, title, text } = ACTIONS[action];

  return prisma.$transaction(
    async (tx) => {
      // Same lock the Registrar uses, so both cannot change a request at once.
      await tx.$queryRaw`SELECT id FROM room_requests WHERE id = ${id} FOR UPDATE`;
      const current = await tx.roomRequest.findUnique({ where: { id } });
      if (!current) throw new HttpError(404, "Request not found.");
      if (current.requesterId === userId) throw new HttpError(403, "You cannot decide your own request.");
      if (!from.includes(current.status)) {
        throw new HttpError(409, "This request has already moved on. Refresh the page.");
      }

      await tx.roomRequest.update({
        where: { id },
        data: { status: to, hodReviewedById: userId, hodReviewedAt: new Date(), hodReviewNote: note || null },
      });
      await tx.roomRequestHistory.create({
        data: { roomRequestId: id, actorId: userId, oldStatus: current.status, newStatus: to, note: note || null },
      });
      await tx.notification.create({
        data: {
          userId: current.requesterId,
          type: action === "approve" ? "SUCCESS" : "WARNING",
          title: `Room request ${title}`,
          message: `Your room request "${current.purpose}" was ${text}.${note ? ` Note: ${note}` : ""}`,
        },
      });

      if (action === "approve") {
        const registrars = await tx.user.findMany({
          where: { status: "ACTIVE", userRoles: { some: { role: { name: "Registrar" } } } },
          select: { id: true },
        });
        await tx.notification.createMany({
          data: registrars.map(({ id: registrarId }) => ({
            userId: registrarId,
            title: "Room request waiting for allocation",
            message: `"${current.purpose}" was approved by the HOD.`,
          })),
        });
      }
      return { ok: true };
    },
    { maxWait: 5_000, timeout: 15_000 },
  );
});
