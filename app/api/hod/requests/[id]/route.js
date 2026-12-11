import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, readDecision, roleRoute } from "../../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

// The HOD decides before allocation. Allocated bookings belong to the Registrar.
const ACTIONS = {
  approve: { from: ["PENDING"], to: "APPROVED", text: "approved by the HOD and sent to the Registrar" },
  reject: { from: ["PENDING"], to: "REJECTED", text: "rejected by the HOD" },
  cancel: { from: ["PENDING", "APPROVED"], to: "CANCELLED", text: "cancelled by the HOD" },
};

export const POST = roleRoute(["HOD"], async ({ request, params, userId }) => {
  const id = parseId(params.id);
  const { action, note } = await readDecision(request);
  if (!Object.hasOwn(ACTIONS, action)) throw new HttpError(400, "Unknown action.");
  if (action !== "approve" && !note) throw new HttpError(400, "Please give a reason.");
  const { from, to, text } = ACTIONS[action];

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
        data: { status: to, reviewedById: userId, reviewedAt: new Date(), reviewNote: note || null },
      });
      await tx.roomRequestHistory.create({
        data: { roomRequestId: id, actorId: userId, oldStatus: current.status, newStatus: to, note: note || null },
      });
      await tx.notification.create({
        data: {
          userId: current.requesterId,
          type: action === "approve" ? "SUCCESS" : "WARNING",
          title: `Room request ${to.toLowerCase()}`,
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
