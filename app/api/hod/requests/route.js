import { prisma } from "../../../../lib/prisma.js";
import { HttpError, roleRoute } from "../../../../lib/registrar/api.js";
import { REQUEST_INCLUDE, toRequest } from "../../../../lib/registrar/format.js";
import { ALLOCATED, CLOSED, WITH_HOD, WITH_REGISTRAR } from "../../../../lib/registrar/status.js";

export const dynamic = "force-dynamic";

const VIEWS = {
  pending: WITH_HOD,
  forwarded: WITH_REGISTRAR,
  allocated: ALLOCATED,
  closed: CLOSED,
};

export const GET = roleRoute(["HOD"], async ({ request }) => {
  const view = new URL(request.url).searchParams.get("view") ?? "pending";
  if (!Object.hasOwn(VIEWS, view)) throw new HttpError(400, "Unknown view.");

  const [requests, byStatus] = await Promise.all([
    prisma.roomRequest.findMany({
      where: { status: { in: VIEWS[view] } },
      // Waiting requests: soonest first. History: newest first.
      orderBy: [{ requestDate: view === "pending" ? "asc" : "desc" }, { startTime: "asc" }],
      take: 200,
      include: REQUEST_INCLUDE,
    }),
    prisma.roomRequest.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = Object.fromEntries(
    Object.entries(VIEWS).map(([key, statuses]) => [
      key,
      byStatus.filter((row) => statuses.includes(row.status)).reduce((sum, row) => sum + row._count._all, 0),
    ]),
  );
  return { requests: requests.map(toRequest), counts };
});
