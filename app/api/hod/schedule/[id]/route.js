import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, roleRoute } from "../../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

/** Remove one lecture. */
export const DELETE = roleRoute(["HOD"], async ({ params }) => {
  const removed = await prisma.$executeRaw`DELETE FROM room_schedule WHERE id = ${parseId(params.id)}`;
  if (!removed) throw new HttpError(404, "Lecture not found.");
  return { ok: true };
});
