import { prisma } from "../../../lib/prisma.js";
import { roleRoute } from "../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

const EVERYONE = ["Student", "Lecturer", "HOD", "Registrar", "Facility Officer", "System Manager"];
const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

export const GET = roleRoute(EVERYONE, async () => {
  const rows = await prisma.$queryRaw`SELECT id, title, filename, study_year, semester, batch, updated_at FROM timetable_files
    ORDER BY study_year, semester, batch, updated_at DESC`;
  return rows.map((row) => ({
    id: row.id.toString(),
    title: row.title,
    filename: row.filename,
    year: row.study_year,
    semester: row.semester,
    batch: row.batch,
    updated: format.format(row.updated_at),
  }));
});
