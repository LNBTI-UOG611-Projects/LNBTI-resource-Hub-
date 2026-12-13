import { prisma } from "../prisma.js";
import { HttpError } from "./api.js";

/** "HP Laptop 01" and "HP Laptop 02" are both units of "HP Laptop". */
export const groupName = (name) => name.replace(/\s+\d{2}$/, "").trim();

/** Which groups have a photo: name -> image URL. Empty if the table is not set up yet. */
export async function imageUrls() {
  try {
    const rows = await prisma.$queryRaw`SELECT name, updated_at FROM equipment_images`;
    return new Map(
      rows.map((r) => [r.name, `/api/equipment-image?name=${encodeURIComponent(r.name)}&v=${r.updated_at.getTime()}`]),
    );
  } catch {
    return new Map();
  }
}

/** Accepts only a small JPEG data URL (the browser shrinks photos before sending). */
export function readImage(dataUrl) {
  const match = typeof dataUrl === "string" && dataUrl.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  const data = match ? Buffer.from(match[1], "base64") : null;
  if (!data || data.length > 400_000 || data[0] !== 0xff || data[1] !== 0xd8) {
    throw new HttpError(400, "Choose a photo (JPG or PNG).");
  }
  return data;
}

export async function saveImage(name, data) {
  try {
    await prisma.$executeRaw`
      INSERT INTO equipment_images (name, mime_type, data) VALUES (${name}, 'image/jpeg', ${data})
      ON CONFLICT (name) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
  } catch (error) {
    console.error("Saving the photo failed.", { message: error?.message });
    throw new HttpError(500, "Photo not saved. Run: node scripts/add-equipment-images.mjs");
  }
}
