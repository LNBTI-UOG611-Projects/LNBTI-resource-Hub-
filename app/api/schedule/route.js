import { prisma } from "../../../lib/prisma.js";
import { HttpError, parseId, roleRoute } from "../../../lib/registrar/api.js";
import { byName, loadBuildings } from "../../../lib/schedule/rooms.js";

export const dynamic = "force-dynamic";

const EVERYONE = ["Student", "Lecturer", "HOD", "Registrar", "Facility Officer", "System Manager"];

/**
 * No query: the campuses with their rooms.
 * ?room=ID: every lecture in that room for the week.
 */
export const GET = roleRoute(EVERYONE, async ({ request }) => {
  const room = new URL(request.url).searchParams.get("room");
  if (room !== null) {
    const id = parseId(room);
    const slots = await prisma.$queryRaw`
      SELECT id, weekday, to_char(start_time, 'HH24:MI') AS start, to_char(end_time, 'HH24:MI') AS "end", subject, lecturer, batch
      FROM room_schedule WHERE room_id = ${id} ORDER BY weekday, start_time`;
    return {
      slots: slots.map((s) => ({ id: s.id.toString(), day: s.weekday, start: s.start, end: s.end, subject: s.subject, lecturer: s.lecturer, batch: s.batch })),
    };
  }

  const [buildings, counts] = await Promise.all([
    loadBuildings(),
    prisma.$queryRaw`SELECT room_id, count(*)::int AS lectures FROM room_schedule GROUP BY room_id`,
  ]);
  const count = new Map(counts.map((row) => [row.room_id.toString(), row.lectures]));
  return {
    campuses: buildings.map((b) => ({
      id: b.id.toString(),
      name: b.name,
      rooms: b.rooms
        .map((r) => ({ id: r.id.toString(), name: r.name, lectures: count.get(r.id.toString()) ?? 0 }))
        .sort(byName),
    })),
  };
});
