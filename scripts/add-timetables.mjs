// Adds ONE new table for timetable files. Existing tables and data are not touched. Safe to run again.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

try {
  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS timetable_files (
      id BIGSERIAL NOT NULL,
      title VARCHAR(150) NOT NULL,
      filename VARCHAR(255) NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      data BYTEA NOT NULL,
      uploaded_by_id BIGINT NOT NULL,
      updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
      CONSTRAINT timetable_files_pkey PRIMARY KEY (id)
    )`;
  await prisma.$executeRaw`
    ALTER TABLE timetable_files
      ADD COLUMN IF NOT EXISTS study_year INT,
      ADD COLUMN IF NOT EXISTS semester INT,
      ADD COLUMN IF NOT EXISTS batch VARCHAR(50)`;

  const schema = "prisma/schema.prisma";
  if (!readFileSync(schema, "utf8").includes("model TimetableFile")) {
    appendFileSync(schema, `
model TimetableFile {
  id           BigInt   @id @default(autoincrement())
  title        String   @db.VarChar(150)
  filename     String   @db.VarChar(255)
  mimeType     String   @map("mime_type") @db.VarChar(100)
  data         Bytes
  uploadedById BigInt   @map("uploaded_by_id")
  updatedAt    DateTime @default(now()) @map("updated_at") @db.Timestamptz(6)

  @@map("timetable_files")
}
`);
  }
  const code = readFileSync(schema, "utf8");
  if (!code.includes('@map("study_year")')) {
    const fields = '  studyYear    Int?     @map("study_year")\n  semester     Int?\n  batch        String?  @db.VarChar(50)\n';
    writeFileSync(schema, code.replace(/model TimetableFile \{\r?\n/, (start) => start + fields));
  }
  console.log("Timetable table is ready.");
} finally {
  await prisma.$disconnect();
}
