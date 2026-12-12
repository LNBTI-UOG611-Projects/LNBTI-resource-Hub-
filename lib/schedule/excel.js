import ExcelJS from "exceljs";
import { HttpError } from "../registrar/api.js";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const HEADERS = ["Campus", "Room", "Day", "Start", "End", "Subject", "Lecturer", "Batch"];
const MAX_ROWS = 2000;
const MAX_ERRORS = 15;

const norm = (text) => String(text).toLowerCase().replace(/[^a-z0-9]/g, "");

/** Text of a cell, whatever kind of cell it is. */
function cellValue(cell) {
  let value = cell.value;
  if (value && typeof value === "object" && !(value instanceof Date)) {
    value = value.result ?? value.text ?? value.richText?.map((part) => part.text).join("") ?? "";
  }
  return value;
}

const pad = (n) => String(n).padStart(2, "0");
const clock = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** Minutes after midnight from "09:00", "9.30", "2pm", an Excel time or a Date. Null if unreadable. */
export function readTime(value) {
  if (value instanceof Date) return value.getUTCHours() * 60 + value.getUTCMinutes();
  if (typeof value === "number") {
    if (value > 0 && value < 1) return Math.round(value * 1440);
    return Number.isInteger(value) && value >= 0 && value <= 23 ? value * 60 : null;
  }
  const match = String(value ?? "").trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const half = match[3]?.toLowerCase();
  if (half === "pm" && hours < 12) hours += 12;
  if (half === "am" && hours === 12) hours = 0;
  return hours > 23 || minutes > 59 ? null : hours * 60 + minutes;
}

function readDay(value) {
  const text = norm(value);
  const index = DAYS.findIndex((day) => text.length >= 3 && norm(day).startsWith(text.slice(0, 3)) && norm(day).startsWith(text));
  return index === -1 ? null : index + 1;
}

/** Builds lookups so "Main", "Main Campus" and "MAIN" all find the same campus, and "LR1" or "1" finds Lecture Room 1. */
function lookups(buildings) {
  const campuses = new Map();
  for (const building of buildings) {
    const rooms = new Map();
    for (const room of building.rooms) {
      const keys = [norm(room.name), norm(room.code)];
      const number = room.name.match(/(\d+)\s*$/)?.[1];
      if (number) keys.push(number, `lr${number}`, `room${number}`, `lectureroom${number}`);
      for (const key of keys) if (!rooms.has(key)) rooms.set(key, room);
    }
    for (const key of [norm(building.name), norm(building.code), norm(building.name.replace(/campus/i, ""))]) {
      if (key) campuses.set(key, { building, rooms });
    }
  }
  return campuses;
}

/** Reads the uploaded Excel file. Throws one message listing every problem (up to 15) with row numbers. */
export async function parseWorkbook(buffer, buildings) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new HttpError(400, "This is not a valid Excel (.xlsx) file.");
  }
  const sheet = workbook.getWorksheet("Timetable") ?? workbook.worksheets[0];
  if (!sheet) throw new HttpError(400, "The Excel file is empty.");

  const columns = {};
  sheet.getRow(1).eachCell((cell, number) => {
    columns[norm(cellValue(cell) ?? "")] = number;
  });
  const missing = HEADERS.filter((header) => !columns[norm(header)]);
  if (missing.length) {
    throw new HttpError(400, `The first row must have these headings: ${HEADERS.join(", ")}. Missing: ${missing.join(", ")}.`);
  }
  if (sheet.rowCount - 1 > MAX_ROWS) throw new HttpError(400, `Too many rows. The limit is ${MAX_ROWS}.`);

  const campuses = lookups(buildings);
  const errors = [];
  const rows = [];
  const problem = (row, text) => errors.length < MAX_ERRORS && errors.push(`Row ${row}: ${text}`);

  for (let number = 2; number <= sheet.rowCount; number++) {
    const row = sheet.getRow(number);
    const get = (header) => cellValue(row.getCell(columns[norm(header)]));
    if (HEADERS.every((header) => String(get(header) ?? "").trim() === "")) continue;

    const campus = campuses.get(norm(get("Campus") ?? ""));
    const room = campus?.rooms.get(norm(get("Room") ?? ""));
    const day = readDay(get("Day") ?? "");
    const start = readTime(get("Start"));
    const end = readTime(get("End"));
    const subject = String(get("Subject") ?? "").trim().slice(0, 150);

    if (!campus) problem(number, `campus "${get("Campus") ?? ""}" not found. Use: ${buildings.map((b) => b.name).join(" or ")}.`);
    else if (!room) problem(number, `room "${get("Room") ?? ""}" not found in ${campus.building.name}. See the Rooms sheet.`);
    else if (!day) problem(number, `day "${get("Day") ?? ""}" is not a day name (Monday to Sunday).`);
    else if (start === null || end === null) problem(number, "start and end must be times like 09:00.");
    else if (end <= start) problem(number, "the end time must be after the start time.");
    else if (!subject) problem(number, "the subject is empty.");
    else {
      rows.push({
        row: number,
        buildingId: campus.building.id,
        roomId: room.id,
        roomName: room.name,
        day,
        start,
        end,
        subject,
        lecturer: String(get("Lecturer") ?? "").trim().slice(0, 150),
        batch: String(get("Batch") ?? "").trim().slice(0, 100),
      });
    }
  }

  // Two lectures cannot use the same room at the same time.
  if (errors.length === 0) {
    const sorted = [...rows].sort((a, b) => (a.roomId < b.roomId ? -1 : a.roomId > b.roomId ? 1 : 0) || a.day - b.day || a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      const [before, now] = [sorted[i - 1], sorted[i]];
      if (before.roomId === now.roomId && before.day === now.day && now.start < before.end) {
        problem(now.row, `${now.roomName} on ${DAYS[now.day - 1]} overlaps row ${before.row} (${clock(before.start)}–${clock(before.end)}).`);
      }
    }
  }

  if (errors.length) throw new HttpError(400, `Nothing was saved. Please fix these and upload again:\n${errors.join("\n")}`);
  if (rows.length === 0) throw new HttpError(400, "The file has no timetable rows.");
  return rows;
}

/** The Excel file HOD downloads: current timetable (or examples), plus a sheet listing valid rooms. */
export async function buildWorkbook(buildings, slots) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Timetable", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = [
    { header: "Campus", width: 16 },
    { header: "Room", width: 18 },
    { header: "Day", width: 14 },
    { header: "Start", width: 10, style: { numFmt: "@" } },
    { header: "End", width: 10, style: { numFmt: "@" } },
    { header: "Subject", width: 34 },
    { header: "Lecturer", width: 24 },
    { header: "Batch", width: 18 },
  ];
  const head = sheet.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF43206F" } };

  const rows = slots.length
    ? slots.map((s) => [s.campus, s.room, DAYS[s.weekday - 1], s.start, s.end, s.subject, s.lecturer ?? "", s.batch ?? ""])
    : [["Main Campus", buildings[0]?.rooms[0]?.name ?? "Lecture Room 1", "Monday", "09:00", "11:00", "Example: Database Systems", "Mr. Perera", "Year 3 Sem 1"]];
  for (const row of rows) sheet.addRow(row);

  const lastRow = Math.max(rows.length + 1, 300);
  for (let r = 2; r <= lastRow; r++) {
    sheet.getCell(`A${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`"${buildings.map((b) => b.name).join(",")}"`] };
    sheet.getCell(`C${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`"${DAYS.join(",")}"`] };
    sheet.getCell(`D${r}`).numFmt = "@";
    sheet.getCell(`E${r}`).numFmt = "@";
  }

  const rooms = workbook.addWorksheet("Rooms");
  rooms.addRow(["Campus", "Room name (use this in the Room column)"]).font = { bold: true };
  rooms.getColumn(1).width = 18;
  rooms.getColumn(2).width = 40;
  for (const building of buildings) for (const room of building.rooms) rooms.addRow([building.name, room.name]);

  const help = workbook.addWorksheet("How to use");
  for (const line of [
    "1. Fill the Timetable sheet: one row for each lecture.",
    "2. Times look like 09:00 and 11:00. Days are Monday to Sunday.",
    "3. Room names must match the Rooms sheet.",
    "4. Upload the file in the system. It REPLACES the timetable of every campus listed in the file.",
    "5. If any row has a problem, nothing is saved and the system tells you which row to fix.",
  ]) help.addRow([line]);
  help.getColumn(1).width = 100;

  return workbook.xlsx.writeBuffer();
}

export { clock };
