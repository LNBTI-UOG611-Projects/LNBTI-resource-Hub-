import { HttpError } from "../registrar/api.js";

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = {
  pdf: { mime: "application/pdf", starts: "25504446" },
  png: { mime: "image/png", starts: "89504e47" },
  jpg: { mime: "image/jpeg", starts: "ffd8ff" },
  jpeg: { mime: "image/jpeg", starts: "ffd8ff" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", starts: "504b0304" },
  csv: { mime: "text/csv", starts: "" },
};

/** Reads the upload form. The file type comes from our own list, never from the browser. */
export async function readTimetableForm(request) {
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 100_000) {
    throw new HttpError(413, "The file must be smaller than 4 MB.");
  }
  const form = await request.formData().catch(() => null);
  if (!form) throw new HttpError(400, "Invalid upload.");

  const title = String(form.get("title") ?? "").trim().slice(0, 150);
  if (!title) throw new HttpError(400, "Enter a title.");

  const year = Number(form.get("year"));
  const semester = Number(form.get("semester"));
  const batch = String(form.get("batch") ?? "").trim().slice(0, 50);
  if (![1, 2, 3, 4].includes(year)) throw new HttpError(400, "Choose the year.");
  if (![1, 2].includes(semester)) throw new HttpError(400, "Choose the semester.");
  if (!batch) throw new HttpError(400, "Enter the batch.");
  const details = { title, year, semester, batch };

  const upload = form.get("file");
  if (!upload || typeof upload === "string" || upload.size === 0) return { ...details, file: null };
  if (upload.size > MAX_BYTES) throw new HttpError(413, "The file must be smaller than 4 MB.");

  const filename = upload.name.slice(-255);
  const extension = filename.split(".").pop().toLowerCase();
  const type = Object.hasOwn(TYPES, extension) ? TYPES[extension] : null;
  const data = Buffer.from(await upload.arrayBuffer());
  if (!type || !data.toString("hex", 0, 4).startsWith(type.starts)) {
    throw new HttpError(400, "Upload a PDF, picture (PNG/JPG), Excel (.xlsx) or CSV file.");
  }
  return { ...details, file: { filename, mime: type.mime, data } };
}
