import { prisma } from "../prisma.js";

/** Active buildings that have rooms, with their rooms (ids as BigInt). */
export async function loadBuildings() {
  return prisma.building.findMany({
    where: { isActive: true, rooms: { some: { status: { not: "RETIRED" } } } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      code: true,
      rooms: { where: { status: { not: "RETIRED" } }, orderBy: { code: "asc" }, select: { id: true, name: true, code: true } },
    },
  });
}

// "Lecture Room 2" should come before "Lecture Room 10".
export const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
