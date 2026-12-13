import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "../../../../../lib/auth/session.js";
import { prisma } from "../../../../../lib/prisma.js";
import { buildWorkbook } from "../../../../../lib/schedule/excel.js";
import { loadBuildings } from "../../../../../lib/schedule/rooms.js";

export const dynamic = "force-dynamic";

/** Download the current timetable as Excel (or the empty template). Only the HOD. */
export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return new NextResponse(null, { status: 401 });
  if (!user.roles.includes("HOD")) return new NextResponse(null, { status: 403 });

  const buildings = await loadBuildings();
  const slots = await prisma.$queryRaw`
    SELECT b.name AS campus, r.name AS room, s.weekday, to_char(s.start_time, 'HH24:MI') AS start,
           to_char(s.end_time, 'HH24:MI') AS "end", s.subject, s.lecturer, s.batch
    FROM room_schedule s JOIN rooms r ON r.id = s.room_id JOIN buildings b ON b.id = r.building_id
    ORDER BY b.name, r.code, s.weekday, s.start_time`;
  const buffer = await buildWorkbook(buildings, slots);

  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="lecture-room-timetable.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
