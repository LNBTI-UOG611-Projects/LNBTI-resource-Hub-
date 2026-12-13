import { prisma } from "../../../lib/prisma.js";
import { HttpError, roleRoute } from "../../../lib/registrar/api.js";
import { getAuthenticatedUser } from "../../../lib/auth/session.js";
import { REQUEST_INCLUDE, todayInColombo, toRequest } from "../../../lib/registrar/format.js";

export const dynamic = "force-dynamic";

const REQUESTERS = ["Student", "Lecturer"];

export const GET = roleRoute(REQUESTERS, async ({ userId }) => {
  const [buildings, requests] = await Promise.all([
    prisma.building.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.roomRequest.findMany({
      where: { requesterId: userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: REQUEST_INCLUDE,
    }),
  ]);
  return {
    buildings: buildings.map((b) => ({ id: b.id.toString(), name: b.name })),
    requests: requests.map(toRequest),
  };
});

// "normal" becomes STUDENT or LECTURE by who asks. Special rooms go straight to the Registrar.
const TYPES = ["normal", "EVENT", "SPECIAL"];

/** A new room request goes to the HOD (PENDING_HOD). Special-room requests go to the Registrar (PENDING_REGISTRAR). */
export const POST = roleRoute(REQUESTERS, async ({ request, userId }) => {
  const body = await request.json().catch(() => null);
  const kind = TYPES.includes(body?.type) ? body.type : "normal";
  const purpose = typeof body?.purpose === "string" ? body.purpose.trim().slice(0, 500) : "";
  const participants = body?.participants;
  const date = new Date(`${body?.date}T00:00:00Z`);
  const startTime = new Date(`1970-01-01T${body?.start}:00Z`);
  const endTime = new Date(`1970-01-01T${body?.end}:00Z`);

  if (!/^[1-9]\d{0,17}$/.test(String(body?.buildingId))) throw new HttpError(400, "Choose a building.");
  if (!purpose) throw new HttpError(400, "Give a purpose.");
  if (!Number.isInteger(participants) || participants < 1 || participants > 1000) {
    throw new HttpError(400, "Enter the number of people.");
  }
  if ([date, startTime, endTime].some((value) => Number.isNaN(value.getTime()))) {
    throw new HttpError(400, "Enter the date and both times.");
  }
  if (date < todayInColombo()) throw new HttpError(400, "The date is in the past.");
  if (endTime <= startTime) throw new HttpError(400, "The end time must be after the start time.");

  const building = await prisma.building.findUnique({ where: { id: BigInt(body.buildingId) } });
  if (!building?.isActive) throw new HttpError(400, "That building is not available.");

  const user = await getAuthenticatedUser();
  const requestType = kind === "normal" ? (user.roles.includes("Lecturer") && !user.roles.includes("Student") ? "LECTURE" : "STUDENT") : kind;
  const status = requestType === "SPECIAL" ? "PENDING_REGISTRAR" : "PENDING_HOD";
  const reviewers = requestType === "SPECIAL" ? "Registrar" : "HOD";

  await prisma.$transaction(async (tx) => {
    const created = await tx.roomRequest.create({
      data: { requesterId: userId, buildingId: building.id, purpose, participants, requestDate: date, startTime, endTime, requestType, status },
    });
    await tx.roomRequestHistory.create({ data: { roomRequestId: created.id, actorId: userId, newStatus: status } });
    const people = await tx.user.findMany({
      where: { status: "ACTIVE", userRoles: { some: { role: { name: reviewers } } } },
      select: { id: true },
    });
    await tx.notification.createMany({
      data: people.map(({ id }) => ({ userId: id, title: "New room request", message: `"${purpose}" is waiting for your decision.` })),
    });
  });
  return { ok: true };
});
