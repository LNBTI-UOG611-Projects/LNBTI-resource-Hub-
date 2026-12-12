/*
  Warnings:

  - You are about to drop the column `batch_id` on the `timetables` table. All the data in the column will be lost.
  - You are about to drop the `batches` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_batch_memberships` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[academic_term_id]` on the table `timetables` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "batches" DROP CONSTRAINT "batches_building_id_fkey";

-- DropForeignKey
ALTER TABLE "timetables" DROP CONSTRAINT "timetables_batch_id_fkey";

-- DropForeignKey
ALTER TABLE "user_batch_memberships" DROP CONSTRAINT "user_batch_memberships_batch_id_fkey";

-- DropForeignKey
ALTER TABLE "user_batch_memberships" DROP CONSTRAINT "user_batch_memberships_user_id_fkey";

-- DropIndex
DROP INDEX "timetables_academic_term_id_idx";

-- DropIndex
DROP INDEX "timetables_batch_id_academic_term_id_key";

-- AlterTable
ALTER TABLE "timetables" DROP COLUMN "batch_id";

-- DropTable
DROP TABLE "batches";

-- DropTable
DROP TABLE "user_batch_memberships";

-- CreateIndex
CREATE UNIQUE INDEX "timetables_academic_term_id_key" ON "timetables"("academic_term_id");
