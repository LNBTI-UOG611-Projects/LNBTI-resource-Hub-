import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, roleRoute } from "../../../../../lib/registrar/api.js";
import { clock, readTime } from "../../../../../lib/schedule/excel.js";

export const dynamic = "force-dynamic";
const MAX_ROWS = 200;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Save the whole sheet of ONE lecture room (?room=ID). It replaces that room's lectures. An empty sheet clears the room. */
export const PUT = roleRoute(["HOD"], async ({ request }) => {
  const roomId = parseId(new URL(request.url).searchParams.get("room"));
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.rows)) throw new HttpError(400, "Invalid request.");
  if (body.rows.length > MAX_ROWS) throw new HttpError(400, `A room can have up to ${MAX_ROWS} lectures.`);

  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room || room.status === "RETIRED") throw new HttpError(404, "Lecture room not found.");

  const errors = [];
  const rows = [];
  body.rows.forEach((raw) => {
    const day = Number(raw?.day);
    const start = readTime(typeof raw?.start === "string" ? raw.start : "");
    const end = readTime(typeof raw?.end === "string" ? raw.end : "");
    const subject = typeof raw?.subject === "string" ? raw.subject.trim().slice(0, 150) : "";
    const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
    const label = `${DAYS[day - 1] ?? "No day"} ${raw?.start || "?"}–${raw?.end || "?"} "${subject || "no subject"}"`;
    const problem = (message) => errors.length < 15 && errors.push(`${label}: ${message}`);

    if (![1, 2, 3, 4, 5, 6, 7].includes(day)) problem("choose the day.");
    else if (start === null || end === null) problem("enter the start and end times.");
    else if (end <= start) problem("the end time must be after the start time.");
    else if (!subject) problem("enter the subject.");
    else rows.push({ day, start, end, subject, lecturer: text(raw.lecturer, 150), batch: text(raw.batch, 100) });
  });

  if (errors.length === 0) {
    const sorted = [...rows].sort((a, b) => a.day - b.day || a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      const [before, now] = [sorted[i - 1], sorted[i]];
      if (before.day === now.day && now.start < before.end) {
        errors.push(`${DAYS[now.day - 1]}: "${now.subject}" (${clock(now.start)}–${clock(now.end)}) overlaps "${before.subject}" (${clock(before.start)}–${clock(before.end)}).`);
        if (errors.length >= 15) break;
      }
    }
  }
  if (errors.length) throw new HttpError(400, `Nothing was saved. Please fix:\n${errors.join("\n")}`);

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`DELETE FROM room_schedule WHERE room_id = ${roomId}`;
    if (rows.length === 0) return;
    await tx.$executeRaw`
      INSERT INTO room_schedule (room_id, weekday, start_time, end_time, subject, lecturer, batch)
      SELECT ${roomId.toString()}::bigint, * FROM unnest(
        ${rows.map((r) => r.day)}::int[],
        ${rows.map((r) => clock(r.start))}::text[]::time[],
        ${rows.map((r) => clock(r.end))}::text[]::time[],
        ${rows.map((r) => r.subject)}::text[],
        ${rows.map((r) => r.lecturer || null)}::text[],
        ${rows.map((r) => r.batch || null)}::text[])`;
  });
  return { ok: true, saved: rows.length };
});
