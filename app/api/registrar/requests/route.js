import { prisma } from "../../../../lib/prisma.js";
import { HttpError, registrarRoute } from "../../../../lib/registrar/api.js";
import { REQUEST_INCLUDE, toRequest } from "../../../../lib/registrar/format.js";
import { ALLOCATED, CLOSED, WITH_REGISTRAR } from "../../../../lib/registrar/status.js";

export const dynamic = "force-dynamic";

// PENDING_REGISTRAR = the HOD has approved it and it is waiting for the Registrar.
const VIEWS = {
  awaiting: WITH_REGISTRAR,
  allocated: ALLOCATED,
  closed: CLOSED,
};

export const GET = registrarRoute(async ({ request }) => {
  const view = new URL(request.url).searchParams.get("view") ?? "awaiting";
  if (!Object.hasOwn(VIEWS, view)) throw new HttpError(400, "Unknown view.");

  const requests = await prisma.roomRequest.findMany({
    where: { status: { in: VIEWS[view] } },
    orderBy: [{ requestDate: "asc" }, { startTime: "asc" }],
    take: 200,
    include: REQUEST_INCLUDE,
  });
  return requests.map(toRequest);
});
