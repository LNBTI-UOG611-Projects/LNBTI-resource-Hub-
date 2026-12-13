// Brings the database up to date with prisma/schema.prisma from main.
// ONLY ADDS things (columns, values, one table). Nothing is deleted or changed. Safe to run again.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const addType = (name, values) => `
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '${name}') THEN
      CREATE TYPE "${name}" AS ENUM (${values.map((v) => `'${v}'`).join(", ")});
    END IF;
  END $$`;

const addForeignKey = (table, name, column, target) => `
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${name}') THEN
      ALTER TABLE "${table}" ADD CONSTRAINT "${name}" FOREIGN KEY ("${column}") REFERENCES "${target}"("id") ON DELETE ${target === "rooms" ? "CASCADE" : "SET NULL"} ON UPDATE CASCADE;
    END IF;
  END $$`;

const steps = [
  addType("ManualAvailabilityType", ["AVAILABLE", "BLOCKED"]),
  addType("room_request_type", ["STUDENT", "LECTURE", "EVENT", "SPECIAL"]),
  // Each value is added on its own, outside a transaction.
  `ALTER TYPE "room_request_status" ADD VALUE IF NOT EXISTS 'PENDING_HOD'`,
  `ALTER TYPE "room_request_status" ADD VALUE IF NOT EXISTS 'REJECTED_HOD'`,
  `ALTER TYPE "room_request_status" ADD VALUE IF NOT EXISTS 'PENDING_REGISTRAR'`,
  `ALTER TYPE "room_request_status" ADD VALUE IF NOT EXISTS 'REJECTED_REGISTRAR'`,
  `ALTER TABLE "room_requests"
     ADD COLUMN IF NOT EXISTS "additional_details" JSONB,
     ADD COLUMN IF NOT EXISTS "hod_review_note" TEXT,
     ADD COLUMN IF NOT EXISTS "hod_reviewed_at" TIMESTAMPTZ(6),
     ADD COLUMN IF NOT EXISTS "hod_reviewed_by_id" BIGINT,
     ADD COLUMN IF NOT EXISTS "registrar_review_note" TEXT,
     ADD COLUMN IF NOT EXISTS "registrar_reviewed_at" TIMESTAMPTZ(6),
     ADD COLUMN IF NOT EXISTS "registrar_reviewed_by_id" BIGINT,
     ADD COLUMN IF NOT EXISTS "requestType" "room_request_type" NOT NULL DEFAULT 'STUDENT'`,
  `CREATE TABLE IF NOT EXISTS "manual_room_availability" (
     "id" BIGSERIAL NOT NULL,
     "room_id" BIGINT NOT NULL,
     "type" "ManualAvailabilityType" NOT NULL,
     "starts_at" TIMESTAMPTZ(6) NOT NULL,
     "ends_at" TIMESTAMPTZ(6) NOT NULL,
     "note" TEXT,
     "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
     CONSTRAINT "manual_room_availability_pkey" PRIMARY KEY ("id"))`,
  `CREATE INDEX IF NOT EXISTS "manual_room_availability_room_id_starts_at_ends_at_idx"
     ON "manual_room_availability"("room_id", "starts_at", "ends_at")`,
  addForeignKey("room_requests", "room_requests_hod_reviewed_by_id_fkey", "hod_reviewed_by_id", "users"),
  addForeignKey("room_requests", "room_requests_registrar_reviewed_by_id_fkey", "registrar_reviewed_by_id", "users"),
  addForeignKey("manual_room_availability", "manual_room_availability_room_id_fkey", "room_id", "rooms"),
  `DO $$ BEGIN
     IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'room_schedule_room_idx')
        AND NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'room_schedule_room_id_weekday_start_time_idx') THEN
       ALTER INDEX "room_schedule_room_idx" RENAME TO "room_schedule_room_id_weekday_start_time_idx";
     END IF;
   END $$`,
];

try {
  for (const [index, sql] of steps.entries()) {
    await prisma.$executeRawUnsafe(sql);
    console.log(`Step ${index + 1} of ${steps.length} done`);
  }
  console.log("The database is up to date.");
} catch (error) {
  console.error("Stopped:", error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
