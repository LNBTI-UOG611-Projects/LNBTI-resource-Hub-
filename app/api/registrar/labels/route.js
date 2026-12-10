import QRCode from "qrcode";
import { prisma } from "../../../../lib/prisma.js";
import { registrarRoute } from "../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

/** One QR image per item. The QR code holds only the asset tag. */
export const GET = registrarRoute(async () => {
  const resources = await prisma.resource.findMany({
    where: { status: { not: "RETIRED" } },
    orderBy: { assetTag: "asc" },
    take: 500,
    select: { assetTag: true, name: true },
  });
  return Promise.all(
    resources.map(async ({ assetTag, name }) => ({
      tag: assetTag,
      name,
      image: await QRCode.toDataURL(assetTag, { margin: 4, width: 320 }),
    })),
  );
});
