import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, readDecision, registrarRoute } from "../../../../../lib/registrar/api.js";
import { WITH_REGISTRAR } from "../../../../../lib/registrar/status.js";

export const dynamic = "force-dynamic";

// action -> request statuses it is allowed from
const ALLOWED = {
  allocate: [...WITH_REGISTRAR, "ALLOCATED"], // from ALLOCATED = move to another room
  reject: WITH_REGISTRAR,
  cancel: ["ALLOCATED"],
};

export const POST = registrarRoute(async ({ request, params, userId }) => {
  const id = parseId(params.id);
  const { action, roomId, note } = await readDecision(request);
  if (!Object.hasOwn(ALLOWED, action)) throw new HttpError(400, "Unknown action.");
  if (action !== "allocate" && !note) throw new HttpError(400, "Please give a reason.");

  return prisma.$transaction(
    async (tx) => {
      // Lock the request so two clicks cannot both decide it.
      await tx.$queryRaw`SELECT id FROM room_requests WHERE id = ${id} FOR UPDATE`;
      const current = await tx.roomRequest.findUnique({ where: { id } });
      if (!current) throw new HttpError(404, "Request not found.");
      if (!ALLOWED[action].includes(current.status)) {
        throw new HttpError(409, "This request has already moved on. Refresh the page.");
      }

      const newStatus = { allocate: "ALLOCATED", reject: "REJECTED_REGISTRAR", cancel: "CANCELLED" }[action];
      const outcome = { allocate: "allocated", reject: "rejected by the Registrar", cancel: "cancelled by the Registrar" }[action];
      let message;

      if (action === "allocate") {
        const newRoomId = parseId(roomId);
        // Lock the room so two allocations of the same room are checked one after the other.
        await tx.$queryRaw`SELECT id FROM rooms WHERE id = ${newRoomId} FOR UPDATE`;
        const room = await tx.room.findUnique({ where: { id: newRoomId } });
        if (!room || room.status !== "AVAILABLE" || room.buildingId !== current.buildingId) {
          throw new HttpError(400, "That room is not available.");
        }
        if (room.capacity < current.participants) throw new HttpError(400, "That room is too small.");

        const clash = await tx.roomAllocation.findFirst({
          where: {
            roomId: newRoomId,
            status: "CONFIRMED",
            roomRequestId: { not: id },
            allocationDate: current.requestDate,
            startTime: { lt: current.endTime },
            endTime: { gt: current.startTime },
          },
        });
        if (clash) throw new HttpError(409, "That room is already booked for this time.");

        await tx.roomAllocation.updateMany({
          where: { roomRequestId: id, status: "CONFIRMED" },
          data: { status: "CANCELLED" },
        });
        await tx.roomAllocation.create({
          data: {
            roomRequestId: id,
            roomId: newRoomId,
            finalizedById: userId,
            allocationDate: current.requestDate,
            startTime: current.startTime,
            endTime: current.endTime,
            notes: note || null,
          },
        });
        message = `Your room request "${current.purpose}" is confirmed. Room: ${room.code}.`;
      } else {
        await tx.roomAllocation.updateMany({
          where: { roomRequestId: id, status: "CONFIRMED" },
          data: { status: "CANCELLED" },
        });
        message = `Your room request "${current.purpose}" was ${outcome}: ${note}`;
      }

      await tx.roomRequest.update({
        where: { id },
        // The Registrar's review is saved in the Registrar columns. The HOD's stays as it was.
        data: {
          status: newStatus,
          registrarReviewedById: userId,
          registrarReviewedAt: new Date(),
          registrarReviewNote: note || null,
        },
      });
      await tx.roomRequestHistory.create({
        data: { roomRequestId: id, actorId: userId, oldStatus: current.status, newStatus, note: note || null },
      });
      await tx.notification.create({
        data: {
          userId: current.requesterId,
          type: action === "allocate" ? "SUCCESS" : "WARNING",
          title: `Room request ${outcome}`,
          message,
        },
      });
      return { ok: true };
    },
    { maxWait: 5_000, timeout: 15_000 },
  );
});
