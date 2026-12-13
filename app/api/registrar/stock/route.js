import { prisma } from "../../../../lib/prisma.js";
import { HttpError, readDecision, registrarRoute } from "../../../../lib/registrar/api.js";
import { groupName } from "../../../../lib/registrar/equipment.js";

export const dynamic = "force-dynamic";

const IN_USE = ["RESERVED", "BORROWED"];

/**
 * Change how many units an item has, or remove it.
 * Units are marked RETIRED, not deleted, so borrowing history stays.
 */
export const POST = registrarRoute(async ({ request }) => {
  const body = await readDecision(request);
  const { action, quantity } = body;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) throw new HttpError(400, "Choose the equipment.");
  if (!["quantity", "remove"].includes(action)) throw new HttpError(400, "Unknown action.");
  if (action === "quantity" && (!Number.isInteger(quantity) || quantity < 1 || quantity > 200)) {
    throw new HttpError(400, "Enter a quantity from 1 to 200. To delete it, use Remove.");
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM resources WHERE name = ${name} OR name LIKE ${`${name} %`} ORDER BY id FOR UPDATE`;
      const matches = await tx.resource.findMany({
        where: { name: { startsWith: name }, status: { not: "RETIRED" } },
        orderBy: { id: "desc" },
      });
      const units = matches.filter((unit) => groupName(unit.name) === name);
      if (units.length === 0) throw new HttpError(404, "Equipment not found.");

      const retire = (list) =>
        tx.resource.updateMany({ where: { id: { in: list.map((u) => u.id) } }, data: { status: "RETIRED" } });

      if (action === "remove") {
        const busy = units.filter((u) => IN_USE.includes(u.status)).length;
        if (busy) throw new HttpError(409, `Cannot remove: ${busy} reserved or borrowed. Get them back first.`);
        await retire(units);
        return;
      }

      const current = units.filter((u) => u.status !== "LOST");
      const change = quantity - current.length;
      if (change < 0) {
        const free = current.filter((u) => u.status === "AVAILABLE");
        if (free.length < -change) {
          throw new HttpError(409, `Only ${free.length} can be removed now. The others are reserved, borrowed or in repair.`);
        }
        await retire(free.slice(0, -change)); // newest first
      } else if (change > 0) {
        const prefix = name.toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 8) || "ITEM";
        const batch = Date.now().toString(36).toUpperCase();
        await tx.resource.createMany({
          data: Array.from({ length: change }, (_, i) => ({
            categoryId: units[0].categoryId,
            name,
            assetTag: `${prefix}-${batch}-${i + 1}`,
          })),
        });
      }
    },
    { maxWait: 5_000, timeout: 20_000 },
  );
  return { ok: true };
});
