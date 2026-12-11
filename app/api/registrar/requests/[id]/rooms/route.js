import { prisma } from "../../../../../../lib/prisma.js";
import { HttpError, parseId, registrarRoute } from "../../../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

/** Rooms in the requested building that are available, big enough and free at that time. */
export const GET = registrarRoute(async ({ params }) => {
  const request = await prisma.roomRequest.findUnique({ where: { id: parseId(params.id) } });
  if (!request) throw new HttpError(404, "Request not found.");

  const rooms = await prisma.room.findMany({
    where: {
      buildingId: request.buildingId,
      status: "AVAILABLE",
      capacity: { gte: request.participants },
      allocations: {
        none: {
          status: "CONFIRMED",
          roomRequestId: { not: request.id },
          allocationDate: request.requestDate,
          startTime: { lt: request.endTime },
          endTime: { gt: request.startTime },
        },
      },
    },
    orderBy: { capacity: "asc" },
  });

  return rooms.map((room) => ({
    id: room.id.toString(),
    code: room.code,
    name: room.name,
    capacity: room.capacity,
    requested: room.id === request.requestedRoomId,
  }));
});
