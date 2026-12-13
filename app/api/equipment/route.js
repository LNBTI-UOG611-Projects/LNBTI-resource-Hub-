import { prisma } from "../../../lib/prisma.js";
import { HttpError, roleRoute } from "../../../lib/registrar/api.js";
import { groupName, imageUrls } from "../../../lib/registrar/equipment.js";

export const dynamic = "force-dynamic";

const BORROWERS = ["Student", "Lecturer"];
const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

/** Equipment grouped by name with live counts, plus this user's own requests. */
export const GET = roleRoute(BORROWERS, async ({ userId }) => {
  const [units, requests] = await Promise.all([
    prisma.resource.findMany({ where: { status: { notIn: ["LOST", "RETIRED"] } }, select: { name: true, status: true } }),
    prisma.resourceRequest.findMany({
      where: { requesterId: userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { items: { include: { resource: { select: { name: true } } } } },
    }),
  ]);

  const stock = new Map();
  const photos = await imageUrls();
  for (const { name: unitName, status } of units) {
    const name = groupName(unitName);
    const row = stock.get(name) ?? { name, total: 0, available: 0, photo: photos.get(name) ?? null };
    row.total += 1;
    if (status === "AVAILABLE") row.available += 1;
    stock.set(name, row);
  }

  return {
    equipment: [...stock.values()].sort((a, b) => a.name.localeCompare(b.name)),
    requests: requests.map((r) => ({
      id: r.id.toString(),
      name: groupName(r.items[0]?.resource.name ?? "Equipment"),
      quantity: r.items.length,
      from: format.format(r.requestedFrom),
      due: format.format(r.dueAt),
      // FULFILLED means the items have been handed over.
      status: r.status === "FULFILLED" ? "COLLECTED" : r.status,
      note: r.reviewNote,
    })),
  };
});

/** A new booking request. It waits as PENDING until the Registrar decides. */
export const POST = roleRoute(BORROWERS, async ({ request, userId }) => {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name : "";
  const purpose = typeof body?.purpose === "string" ? body.purpose.trim().slice(0, 500) : "";
  const quantity = body?.quantity;
  // The form sends Sri Lanka local time.
  const from = new Date(`${body?.from}:00+05:30`);
  const due = new Date(`${body?.due}:00+05:30`);

  if (!name || !purpose) throw new HttpError(400, "Choose an item and give a purpose.");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new HttpError(400, "Enter a quantity from 1 to 20.");
  if (Number.isNaN(from.getTime()) || Number.isNaN(due.getTime())) throw new HttpError(400, "Enter both dates.");
  if (due <= from || due <= new Date()) throw new HttpError(400, "The return time must be later than the start and in the future.");

  const matches = await prisma.resource.findMany({
    where: { name: { startsWith: name }, status: "AVAILABLE" },
    orderBy: { assetTag: "asc" },
  });
  const units = matches.filter((unit) => groupName(unit.name) === name).slice(0, quantity);
  if (units.length < quantity) throw new HttpError(409, `Only ${units.length} available.`);

  await prisma.resourceRequest.create({
    data: {
      requesterId: userId,
      purpose,
      requestedFrom: from,
      dueAt: due,
      items: { create: units.map((unit) => ({ resourceId: unit.id })) },
    },
  });
  return { ok: true };
});
