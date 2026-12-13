import QRCode from "qrcode";
import { prisma } from "../../../../lib/prisma.js";
import { HttpError, readDecision, registrarRoute } from "../../../../lib/registrar/api.js";
import { groupName, imageUrls, readImage, saveImage } from "../../../../lib/registrar/equipment.js";

export const dynamic = "force-dynamic";

/** One QR image per item. The QR code holds only the asset tag. */
export const GET = registrarRoute(async () => {
  const resources = await prisma.resource.findMany({
    where: { status: { not: "RETIRED" } },
    orderBy: { assetTag: "asc" },
    take: 500,
    select: { assetTag: true, name: true, status: true },
  });
  const photos = await imageUrls();
  return Promise.all(
    resources.map(async ({ assetTag, name, status }) => ({
      tag: assetTag,
      name,
      status,
      group: groupName(name),
      photo: photos.get(groupName(name)) ?? null,
      image: await QRCode.toDataURL(assetTag, { margin: 4, width: 320 }),
    })),
  );
});

/** Add new units. Each one gets its own asset tag, and so its own QR code. */
export const POST = registrarRoute(async ({ request }) => {
  const body = await readDecision(request);
  const name = typeof body.name === "string" ? groupName(body.name.trim().replace(/\s+/g, " ")) : "";
  const { quantity } = body;
  if (!name || name.length > 100) throw new HttpError(400, "Enter the equipment name.");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) throw new HttpError(400, "Add 1 to 50 at a time.");

  const photo = body.image ? readImage(body.image) : null; // check it before adding anything

  const category = await prisma.resourceCategory.upsert({ where: { name: "General" }, update: {}, create: { name: "General" } });
  const prefix = name.toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 8) || "ITEM";
  const batch = Date.now().toString(36).toUpperCase();
  await prisma.resource.createMany({
    data: Array.from({ length: quantity }, (_, i) => ({ categoryId: category.id, name, assetTag: `${prefix}-${batch}-${i + 1}` })),
  });
  if (photo) await saveImage(name, photo);
  return { ok: true };
});
