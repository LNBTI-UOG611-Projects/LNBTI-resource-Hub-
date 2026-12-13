import { prisma } from "../../../../../lib/prisma.js";
import { HttpError, parseId, roleRoute } from "../../../../../lib/registrar/api.js";
import { readTimetableForm } from "../../../../../lib/timetables/file.js";

export const dynamic = "force-dynamic";

const found = (count) => {
  if (!count) throw new HttpError(404, "Timetable not found.");
  return { ok: true };
};

/** Change the details, and the file too if a new one is chosen. */
export const POST = roleRoute(["HOD"], async ({ request, params, userId }) => {
  const id = parseId(params.id);
  const { title, year, semester, batch, file } = await readTimetableForm(request);
  if (!file) {
    return found(await prisma.$executeRaw`UPDATE timetable_files SET title = ${title}, study_year = ${year}, semester = ${semester},
      batch = ${batch}, updated_at = now() WHERE id = ${id}`);
  }
  return found(await prisma.$executeRaw`
    UPDATE timetable_files SET title = ${title}, study_year = ${year}, semester = ${semester}, batch = ${batch}, filename = ${file.filename}, mime_type = ${file.mime},
      data = ${file.data}, uploaded_by_id = ${userId}, updated_at = now()
    WHERE id = ${id}`);
});

export const DELETE = roleRoute(["HOD"], async ({ params }) =>
  found(await prisma.$executeRaw`DELETE FROM timetable_files WHERE id = ${parseId(params.id)}`),
);
