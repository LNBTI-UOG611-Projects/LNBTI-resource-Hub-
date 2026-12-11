import { prisma } from "../../../../lib/prisma.js";
import { HttpError, roleRoute } from "../../../../lib/registrar/api.js";
import { readTimetableForm } from "../../../../lib/timetables/file.js";

export const dynamic = "force-dynamic";

/** Upload a new timetable. */
export const POST = roleRoute(["HOD"], async ({ request, userId }) => {
  const { title, year, semester, batch, file } = await readTimetableForm(request);
  if (!file) throw new HttpError(400, "Choose a file.");
  await prisma.$executeRaw`
    INSERT INTO timetable_files (title, study_year, semester, batch, filename, mime_type, data, uploaded_by_id)
    VALUES (${title}, ${year}, ${semester}, ${batch}, ${file.filename}, ${file.mime}, ${file.data}, ${userId})`;
  return { ok: true };
});
