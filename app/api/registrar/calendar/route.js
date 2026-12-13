import { prisma } from "../../../../lib/prisma.js";
import { HttpError, registrarRoute } from "../../../../lib/registrar/api.js";
import { toDate, toTime } from "../../../../lib/registrar/format.js";

export const dynamic = "force-dynamic";

export const GET = registrarRoute(async ({ request }) => {
  const query = new URL(request.url).searchParams;
  const start = new Date((query.get("start") ?? "").slice(0, 10));
  const end = new Date((query.get("end") ?? "").slice(0, 10));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new HttpError(400, "start and end are required.");
  }

  const allocations = await prisma.roomAllocation.findMany({
    where: { status: "CONFIRMED", allocationDate: { gte: start, lte: end } },
    include: { room: true, roomRequest: true },
  });

  return allocations.map((item) => ({
    id: item.id.toString(),
    title: `${item.room.code} · ${item.roomRequest.purpose}`,
    start: `${toDate(item.allocationDate)}T${toTime(item.startTime)}`,
    end: `${toDate(item.allocationDate)}T${toTime(item.endTime)}`,
  }));
});
