import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "../../../../lib/auth/session.js";
import { prisma } from "../../../../lib/prisma.js";

export const dynamic = "force-dynamic";

/** Any signed-in user can open a timetable file. */
export async function GET(request, { params }) {
  if (!(await getAuthenticatedUser())) return new NextResponse(null, { status: 401 });
  const { id } = await params;
  if (!/^[1-9]\d{0,17}$/.test(id)) return new NextResponse(null, { status: 404 });

  const [row] = await prisma.$queryRaw`SELECT filename, mime_type, data FROM timetable_files WHERE id = ${BigInt(id)}`;
  if (!row) return new NextResponse(null, { status: 404 });

  // PDFs and pictures open in the browser; spreadsheets download.
  const show = row.mime_type === "application/pdf" || row.mime_type.startsWith("image/");
  return new NextResponse(Buffer.from(row.data), {
    headers: {
      "Content-Type": row.mime_type,
      "Content-Disposition": `${show ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
