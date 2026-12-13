import { prisma } from "../../../../lib/prisma.js";
import { registrarRoute } from "../../../../lib/registrar/api.js";
import { REQUEST_INCLUDE, todayInColombo, toRequest } from "../../../../lib/registrar/format.js";
import { WITH_HOD, WITH_REGISTRAR } from "../../../../lib/registrar/status.js";

export const dynamic = "force-dynamic";

export const GET = registrarRoute(async () => {
  const today = todayInColombo();

  const [byStatus, bookingsToday, equipment, rooms, upcoming] = await Promise.all([
    prisma.roomRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.roomAllocation.count({ where: { status: "CONFIRMED", allocationDate: today } }),
    prisma.resourceRequest.count({ where: { status: "PENDING" } }),
    prisma.room.findMany({
      orderBy: { code: "asc" },
      select: { code: true, _count: { select: { allocations: { where: { status: "CONFIRMED" } } } } },
    }),
    prisma.roomRequest.findMany({
      where: { status: "ALLOCATED", requestDate: { gte: today } },
      orderBy: [{ requestDate: "asc" }, { startTime: "asc" }],
      take: 5,
      include: REQUEST_INCLUDE,
    }),
  ]);

  const count = (statuses) => byStatus.filter((row) => statuses.includes(row.status)).reduce((sum, row) => sum + row._count._all, 0);

  return {
    stats: { awaiting: count(WITH_REGISTRAR), withHod: count(WITH_HOD), today: bookingsToday, equipment },
    byStatus: byStatus.map((row) => ({ label: row.status, value: row._count._all })),
    byRoom: rooms.map((room) => ({ label: room.code, value: room._count.allocations })),
    upcoming: upcoming.map(toRequest),
  };
});
