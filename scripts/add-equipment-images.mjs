// Adds ONE new table for equipment photos. Existing tables and data are not touched. Safe to run again.
import { appendFileSync, readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

try {
  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS equipment_images (
      name VARCHAR(150) NOT NULL,
      mime_type VARCHAR(50) NOT NULL,
      data BYTEA NOT NULL,
      updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
      CONSTRAINT equipment_images_pkey PRIMARY KEY (name)
    )`;

  // Tell Prisma about the table, so later schema updates do not remove it.
  const schema = "prisma/schema.prisma";
  if (!readFileSync(schema, "utf8").includes("model EquipmentImage")) {
    appendFileSync(schema, `
model EquipmentImage {
  name      String   @id @db.VarChar(150)
  mimeType  String   @map("mime_type") @db.VarChar(50)
  data      Bytes
  updatedAt DateTime @default(now()) @map("updated_at") @db.Timestamptz(6)

  @@map("equipment_images")
}
`);
  }
  console.log("Equipment photo table is ready.");
} finally {
  await prisma.$disconnect();
}
