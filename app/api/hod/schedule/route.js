import { prisma } from "../../../../lib/prisma.js";
import { HttpError, parseId, roleRoute } from "../../../../lib/registrar/api.js";
import { clock, parseWorkbook } from "../../../../lib/schedule/excel.js";
import { loadBuildings } from "../../../../lib/schedule/rooms.js";

export const dynamic = "force-dynamic";
const MAX_BYTES = 2 * 1024 * 1024;

/** Upload an Excel timetable. It replaces the timetable of every campus listed in the file. */
export const POST = roleRoute(["HOD"], async ({ request }) => {
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 100_000) throw new HttpError(413, "The file must be smaller than 2 MB.");
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string" || file.size === 0) throw new HttpError(400, "Choose an Excel file.");
  if (file.size > MAX_BYTES) throw new HttpError(413, "The file must be smaller than 2 MB.");
  if (!file.name.toLowerCase().endsWith(".xlsx")) throw new HttpError(400, "Upload an Excel file (.xlsx).");
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.toString("hex", 0, 4) !== "504b0304") throw new HttpError(400, "This is not a valid Excel (.xlsx) file.");

  const buildings = await loadBuildings();
  const rows = await parseWorkbook(buffer, buildings);
  const campusIds = [...new Set(rows.map((r) => r.buildingId.toString()))];

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`
        DELETE FROM room_schedule WHERE room_id IN (SELECT id FROM rooms WHERE building_id = ANY(${campusIds}::text[]::bigint[]))`;
      await tx.$executeRaw`
        INSERT INTO room_schedule (room_id, weekday, start_time, end_time, subject, lecturer, batch)
        SELECT * FROM unnest(
          ${rows.map((r) => r.roomId.toString())}::text[]::bigint[],
          ${rows.map((r) => r.day)}::int[],
          ${rows.map((r) => clock(r.start))}::text[]::time[],
          ${rows.map((r) => clock(r.end))}::text[]::time[],
          ${rows.map((r) => r.subject)}::text[],
          ${rows.map((r) => r.lecturer || null)}::text[],
          ${rows.map((r) => r.batch || null)}::text[])`;
    },
    { maxWait: 5_000, timeout: 30_000 },
  );

  const names = buildings.filter((b) => campusIds.includes(b.id.toString())).map((b) => b.name);
  return { ok: true, saved: rows.length, campuses: names };
});

/** Remove every lecture of one campus (?campus=ID). */
export const DELETE = roleRoute(["HOD"], async ({ request }) => {
  const campus = parseId(new URL(request.url).searchParams.get("campus"));
  const removed = await prisma.$executeRaw`
    DELETE FROM room_schedule WHERE room_id IN (SELECT id FROM rooms WHERE building_id = ${campus})`;
  return { ok: true, removed };
});
