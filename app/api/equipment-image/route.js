import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "../../../lib/auth/session.js";
import { prisma } from "../../../lib/prisma.js";
import { HttpError, readDecision, registrarRoute } from "../../../lib/registrar/api.js";
import { readImage, saveImage } from "../../../lib/registrar/equipment.js";

export const dynamic = "force-dynamic";

/** Any signed-in user can see equipment photos. */
export async function GET(request) {
  if (!(await getAuthenticatedUser())) return new NextResponse(null, { status: 401 });
  const name = new URL(request.url).searchParams.get("name") ?? "";
  const rows = await prisma.$queryRaw`SELECT data FROM equipment_images WHERE name = ${name}`;
  if (!rows[0]) return new NextResponse(null, { status: 404 });
  return new NextResponse(Buffer.from(rows[0].data), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Only the Registrar can add or change a photo. */
export const POST = registrarRoute(async ({ request }) => {
  const body = await readDecision(request);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 100) throw new HttpError(400, "Choose the equipment.");
  await saveImage(name, readImage(body.image));
  return { ok: true };
});
