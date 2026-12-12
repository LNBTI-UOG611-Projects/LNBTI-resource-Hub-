// Adds ONE new table for lecture-room timetables, and the two campuses with their rooms.
// Existing tables and data are not touched. Safe to run again.
import { appendFileSync, readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const CAMPUSES = [
  { name: "Main Campus", code: "MAIN", rooms: 7 },
  { name: "City Campus", code: "CITY", rooms: 9 },
];

try {
  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS room_schedule (
      id BIGSERIAL NOT NULL,
      room_id BIGINT NOT NULL,
      weekday INT NOT NULL,
      start_time TIME(6) NOT NULL,
      end_time TIME(6) NOT NULL,
      subject VARCHAR(150) NOT NULL,
      lecturer VARCHAR(150),
      batch VARCHAR(100),
      updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
      CONSTRAINT room_schedule_pkey PRIMARY KEY (id)
    )`;
  await prisma.$executeRaw`CREATE INDEX IF NOT EXISTS room_schedule_room_idx ON room_schedule (room_id, weekday, start_time)`;

  const schema = "prisma/schema.prisma";
  if (!readFileSync(schema, "utf8").includes("model RoomSchedule")) {
    appendFileSync(schema, `
model RoomSchedule {
  id        BigInt   @id @default(autoincrement())
  roomId    BigInt   @map("room_id")
  weekday   Int
  startTime DateTime @map("start_time") @db.Time(6)
  endTime   DateTime @map("end_time") @db.Time(6)
  subject   String   @db.VarChar(150)
  lecturer  String?  @db.VarChar(150)
  batch     String?  @db.VarChar(100)
  updatedAt DateTime @default(now()) @map("updated_at") @db.Timestamptz(6)

  @@index([roomId, weekday, startTime])
  @@map("room_schedule")
}
`);
  }

  // Campuses and rooms: only the missing ones are added. Existing names are never changed.
  for (const { name, code, rooms } of CAMPUSES) {
    const building =
      (await prisma.building.findFirst({ where: { OR: [{ code }, { name }] } })) ??
      (await prisma.building.create({ data: { name, code } }));
    for (let n = 1; n <= rooms; n++) {
      const roomCode = `${code}-LR${n}`;
      const exists = await prisma.room.findFirst({
        where: { buildingId: building.id, OR: [{ code: roomCode }, { name: `Lecture Room ${n}` }] },
      });
      if (!exists) await prisma.room.create({ data: { buildingId: building.id, code: roomCode, name: `Lecture Room ${n}`, capacity: 60 } });
    }
  }
  console.log("Timetable rooms are ready (Main Campus 7, City Campus 9).");
} finally {
  await prisma.$disconnect();
}
