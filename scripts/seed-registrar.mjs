// Adds clearly labelled TEST data. Run once:  node scripts/seed-registrar.mjs
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const day = (offset) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return new Date(`${date.toISOString().slice(0, 10)}T00:00:00Z`);
};
const time = (value) => new Date(`1970-01-01T${value}:00Z`);

try {
  if (await prisma.building.findUnique({ where: { code: "TEST" } })) {
    console.log("Test data already exists. Nothing added.");
  } else {
    await prisma.$transaction(async (tx) => {
      // A requester who cannot sign in (inactive, no real password hash).
      const user = await tx.user.create({
        data: { fullName: "TEST Requester", email: "test.requester@example.com", passwordHash: "!", status: "INACTIVE" },
      });
      const building = await tx.building.create({ data: { name: "TEST Building", code: "TEST" } });
      for (const [code, name, capacity] of [["T-LAB", "Test Lab", 40], ["T-HALL", "Test Hall", 120]]) {
        await tx.room.create({ data: { buildingId: building.id, code, name, capacity } });
      }
      for (const [purpose, participants, offset, from, to, status] of [
        ["TEST group meeting", 8, 1, "09:00", "11:00", "PENDING_REGISTRAR"],
        ["TEST extra lecture", 70, 2, "13:00", "15:00", "PENDING_REGISTRAR"],
        ["TEST waiting for HOD", 20, 3, "10:00", "12:00", "PENDING_HOD"],
      ]) {
        await tx.roomRequest.create({
          data: {
            requesterId: user.id, buildingId: building.id, purpose, participants, status,
            requestDate: day(offset), startTime: time(from), endTime: time(to),
          },
        });
      }
      const category = await tx.resourceCategory.create({ data: { name: "TEST equipment" } });
      const resource = await tx.resource.create({
        data: { categoryId: category.id, assetTag: "TEST-PROJ-1", name: "Test Projector" },
      });
      await tx.resourceRequest.create({
        data: {
          requesterId: user.id, purpose: "TEST presentation",
          requestedFrom: new Date(day(1).getTime() + 4 * 3600e3), dueAt: new Date(day(1).getTime() + 6 * 3600e3),
          items: { create: { resourceId: resource.id } },
        },
      });
    }, { timeout: 20_000 });
    console.log("Test data added.");
  }
} finally {
  await prisma.$disconnect();
}
