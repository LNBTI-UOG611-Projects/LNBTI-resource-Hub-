/*
  Warnings:

  - You are about to drop the `AuditLog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Building` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Course` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Issue` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `IssueAssignment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `IssueAttachment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `IssueUpdate` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Notification` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PasswordResetToken` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `QRCodeTransaction` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Resource` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ResourceBorrowRequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ResourceBorrowing` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ResourceCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Room` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RoomAllocation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RoomRequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Semester` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `StudentGroup` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SystemSetting` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TimetableEvent` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TimetableImport` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "room_status" AS ENUM ('AVAILABLE', 'UNAVAILABLE', 'MAINTENANCE', 'RETIRED');

-- CreateEnum
CREATE TYPE "timetable_status" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "upload_status" AS ENUM ('UPLOADED', 'PROCESSING', 'VALIDATED', 'FAILED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "import_row_status" AS ENUM ('PENDING', 'VALID', 'INVALID', 'IMPORTED');

-- CreateEnum
CREATE TYPE "room_request_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'ALLOCATED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "allocation_status" AS ENUM ('CONFIRMED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "resource_condition" AS ENUM ('NEW', 'GOOD', 'FAIR', 'DAMAGED');

-- CreateEnum
CREATE TYPE "resource_status" AS ENUM ('AVAILABLE', 'RESERVED', 'BORROWED', 'MAINTENANCE', 'LOST', 'RETIRED');

-- CreateEnum
CREATE TYPE "resource_request_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "loan_status" AS ENUM ('ACTIVE', 'RETURNED', 'OVERDUE', 'LOST');

-- CreateEnum
CREATE TYPE "issue_status" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED');

-- CreateEnum
CREATE TYPE "issue_priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "notification_type" AS ENUM ('INFO', 'SUCCESS', 'WARNING', 'ERROR');

-- DropForeignKey
ALTER TABLE "AuditLog" DROP CONSTRAINT "AuditLog_actorId_fkey";

-- DropForeignKey
ALTER TABLE "Issue" DROP CONSTRAINT "Issue_reporterId_fkey";

-- DropForeignKey
ALTER TABLE "Issue" DROP CONSTRAINT "Issue_roomId_fkey";

-- DropForeignKey
ALTER TABLE "IssueAssignment" DROP CONSTRAINT "IssueAssignment_assignedById_fkey";

-- DropForeignKey
ALTER TABLE "IssueAssignment" DROP CONSTRAINT "IssueAssignment_assigneeId_fkey";

-- DropForeignKey
ALTER TABLE "IssueAssignment" DROP CONSTRAINT "IssueAssignment_issueId_fkey";

-- DropForeignKey
ALTER TABLE "IssueAttachment" DROP CONSTRAINT "IssueAttachment_issueId_fkey";

-- DropForeignKey
ALTER TABLE "IssueUpdate" DROP CONSTRAINT "IssueUpdate_authorId_fkey";

-- DropForeignKey
ALTER TABLE "IssueUpdate" DROP CONSTRAINT "IssueUpdate_issueId_fkey";

-- DropForeignKey
ALTER TABLE "Notification" DROP CONSTRAINT "Notification_userId_fkey";

-- DropForeignKey
ALTER TABLE "PasswordResetToken" DROP CONSTRAINT "PasswordResetToken_userId_fkey";

-- DropForeignKey
ALTER TABLE "QRCodeTransaction" DROP CONSTRAINT "QRCodeTransaction_requestId_fkey";

-- DropForeignKey
ALTER TABLE "QRCodeTransaction" DROP CONSTRAINT "QRCodeTransaction_scannedById_fkey";

-- DropForeignKey
ALTER TABLE "Resource" DROP CONSTRAINT "Resource_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "ResourceBorrowRequest" DROP CONSTRAINT "ResourceBorrowRequest_requesterId_fkey";

-- DropForeignKey
ALTER TABLE "ResourceBorrowRequest" DROP CONSTRAINT "ResourceBorrowRequest_resourceId_fkey";

-- DropForeignKey
ALTER TABLE "ResourceBorrowRequest" DROP CONSTRAINT "ResourceBorrowRequest_reviewerId_fkey";

-- DropForeignKey
ALTER TABLE "ResourceBorrowing" DROP CONSTRAINT "ResourceBorrowing_borrowerId_fkey";

-- DropForeignKey
ALTER TABLE "ResourceBorrowing" DROP CONSTRAINT "ResourceBorrowing_requestId_fkey";

-- DropForeignKey
ALTER TABLE "Room" DROP CONSTRAINT "Room_buildingId_fkey";

-- DropForeignKey
ALTER TABLE "RoomAllocation" DROP CONSTRAINT "RoomAllocation_allocatedById_fkey";

-- DropForeignKey
ALTER TABLE "RoomAllocation" DROP CONSTRAINT "RoomAllocation_requestId_fkey";

-- DropForeignKey
ALTER TABLE "RoomAllocation" DROP CONSTRAINT "RoomAllocation_roomId_fkey";

-- DropForeignKey
ALTER TABLE "RoomRequest" DROP CONSTRAINT "RoomRequest_hodReviewerId_fkey";

-- DropForeignKey
ALTER TABLE "RoomRequest" DROP CONSTRAINT "RoomRequest_preferredBuildingId_fkey";

-- DropForeignKey
ALTER TABLE "RoomRequest" DROP CONSTRAINT "RoomRequest_preferredRoomId_fkey";

-- DropForeignKey
ALTER TABLE "RoomRequest" DROP CONSTRAINT "RoomRequest_requesterId_fkey";

-- DropForeignKey
ALTER TABLE "TimetableEvent" DROP CONSTRAINT "TimetableEvent_courseId_fkey";

-- DropForeignKey
ALTER TABLE "TimetableEvent" DROP CONSTRAINT "TimetableEvent_groupId_fkey";

-- DropForeignKey
ALTER TABLE "TimetableEvent" DROP CONSTRAINT "TimetableEvent_importId_fkey";

-- DropForeignKey
ALTER TABLE "TimetableEvent" DROP CONSTRAINT "TimetableEvent_roomId_fkey";

-- DropForeignKey
ALTER TABLE "TimetableEvent" DROP CONSTRAINT "TimetableEvent_semesterId_fkey";

-- DropForeignKey
ALTER TABLE "TimetableImport" DROP CONSTRAINT "TimetableImport_semesterId_fkey";

-- DropForeignKey
ALTER TABLE "TimetableImport" DROP CONSTRAINT "TimetableImport_uploadedById_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_studentGroupId_fkey";

-- DropTable
DROP TABLE "AuditLog";

-- DropTable
DROP TABLE "Building";

-- DropTable
DROP TABLE "Course";

-- DropTable
DROP TABLE "Issue";

-- DropTable
DROP TABLE "IssueAssignment";

-- DropTable
DROP TABLE "IssueAttachment";

-- DropTable
DROP TABLE "IssueUpdate";

-- DropTable
DROP TABLE "Notification";

-- DropTable
DROP TABLE "PasswordResetToken";

-- DropTable
DROP TABLE "QRCodeTransaction";

-- DropTable
DROP TABLE "Resource";

-- DropTable
DROP TABLE "ResourceBorrowRequest";

-- DropTable
DROP TABLE "ResourceBorrowing";

-- DropTable
DROP TABLE "ResourceCategory";

-- DropTable
DROP TABLE "Room";

-- DropTable
DROP TABLE "RoomAllocation";

-- DropTable
DROP TABLE "RoomRequest";

-- DropTable
DROP TABLE "Semester";

-- DropTable
DROP TABLE "StudentGroup";

-- DropTable
DROP TABLE "SystemSetting";

-- DropTable
DROP TABLE "TimetableEvent";

-- DropTable
DROP TABLE "TimetableImport";

-- DropTable
DROP TABLE "User";

-- DropEnum
DROP TYPE "AllocationStatus";

-- DropEnum
DROP TYPE "BorrowRequestStatus";

-- DropEnum
DROP TYPE "BorrowingStatus";

-- DropEnum
DROP TYPE "ImportStatus";

-- DropEnum
DROP TYPE "IssuePriority";

-- DropEnum
DROP TYPE "IssueStatus";

-- DropEnum
DROP TYPE "NotificationType";

-- DropEnum
DROP TYPE "QRPurpose";

-- DropEnum
DROP TYPE "QRStatus";

-- DropEnum
DROP TYPE "Role";

-- DropEnum
DROP TYPE "RoomRequestStatus";

-- DropEnum
DROP TYPE "RoomType";

-- CreateTable
CREATE TABLE "roles" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "description" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(30),
    "password_hash" VARCHAR(255) NOT NULL,
    "status" "user_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" BIGINT NOT NULL,
    "role_id" BIGINT NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assigned_by" BIGINT,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "buildings" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "address" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "buildings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "batches" (
    "id" BIGSERIAL NOT NULL,
    "building_id" BIGINT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" BIGSERIAL NOT NULL,
    "building_id" BIGINT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "status" "room_status" NOT NULL DEFAULT 'AVAILABLE',
    "description" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_batch_memberships" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "batch_id" BIGINT NOT NULL,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "left_at" TIMESTAMPTZ(6),

    CONSTRAINT "user_batch_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_terms" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "academic_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetables" (
    "id" BIGSERIAL NOT NULL,
    "batch_id" BIGINT NOT NULL,
    "academic_term_id" BIGINT NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "timetables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_uploads" (
    "id" BIGSERIAL NOT NULL,
    "timetable_id" BIGINT NOT NULL,
    "uploaded_by_id" BIGINT NOT NULL,
    "original_filename" VARCHAR(255) NOT NULL,
    "storage_key" VARCHAR(500) NOT NULL,
    "file_size_bytes" BIGINT,
    "status" "upload_status" NOT NULL DEFAULT 'UPLOADED',
    "error_summary" TEXT,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),

    CONSTRAINT "timetable_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_upload_rows" (
    "id" BIGSERIAL NOT NULL,
    "upload_id" BIGINT NOT NULL,
    "row_number" INTEGER NOT NULL,
    "raw_data" JSONB NOT NULL,
    "status" "import_row_status" NOT NULL DEFAULT 'PENDING',
    "validation_errors" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "timetable_upload_rows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_versions" (
    "id" BIGSERIAL NOT NULL,
    "timetable_id" BIGINT NOT NULL,
    "upload_id" BIGINT,
    "version_no" INTEGER NOT NULL,
    "status" "timetable_status" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ(6),
    "published_by" BIGINT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "timetable_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lectures" (
    "id" BIGSERIAL NOT NULL,
    "timetable_version_id" BIGINT NOT NULL,
    "room_id" BIGINT NOT NULL,
    "academic_term_id" BIGINT NOT NULL,
    "lecturer_id" BIGINT,
    "subject" VARCHAR(150) NOT NULL,
    "weekday" INTEGER NOT NULL,
    "start_time" TIME(6) NOT NULL,
    "end_time" TIME(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lectures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_requests" (
    "id" BIGSERIAL NOT NULL,
    "requester_id" BIGINT NOT NULL,
    "building_id" BIGINT NOT NULL,
    "requested_room_id" BIGINT,
    "request_date" DATE NOT NULL,
    "start_time" TIME(6) NOT NULL,
    "end_time" TIME(6) NOT NULL,
    "purpose" TEXT NOT NULL,
    "participants" INTEGER NOT NULL,
    "status" "room_request_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" BIGINT,
    "reviewed_at" TIMESTAMPTZ(6),
    "review_note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "room_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_allocations" (
    "id" BIGSERIAL NOT NULL,
    "room_request_id" BIGINT NOT NULL,
    "room_id" BIGINT NOT NULL,
    "finalized_by_id" BIGINT NOT NULL,
    "allocation_date" DATE NOT NULL,
    "start_time" TIME(6) NOT NULL,
    "end_time" TIME(6) NOT NULL,
    "status" "allocation_status" NOT NULL DEFAULT 'CONFIRMED',
    "finalized_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "room_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_request_history" (
    "id" BIGSERIAL NOT NULL,
    "room_request_id" BIGINT NOT NULL,
    "actor_id" BIGINT,
    "old_status" VARCHAR(30),
    "new_status" VARCHAR(30) NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "room_request_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_categories" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resources" (
    "id" BIGSERIAL NOT NULL,
    "category_id" BIGINT NOT NULL,
    "building_id" BIGINT,
    "asset_tag" VARCHAR(100) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "serial_number" VARCHAR(150),
    "condition" "resource_condition" NOT NULL DEFAULT 'GOOD',
    "status" "resource_status" NOT NULL DEFAULT 'AVAILABLE',
    "location_note" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_requests" (
    "id" BIGSERIAL NOT NULL,
    "requester_id" BIGINT NOT NULL,
    "requested_from" TIMESTAMPTZ(6) NOT NULL,
    "due_at" TIMESTAMPTZ(6) NOT NULL,
    "purpose" TEXT NOT NULL,
    "status" "resource_request_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" BIGINT,
    "reviewed_at" TIMESTAMPTZ(6),
    "review_note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_request_items" (
    "id" BIGSERIAL NOT NULL,
    "resource_request_id" BIGINT NOT NULL,
    "resource_id" BIGINT NOT NULL,
    "assigned_at" TIMESTAMPTZ(6),

    CONSTRAINT "resource_request_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_loans" (
    "id" BIGSERIAL NOT NULL,
    "resource_request_item_id" BIGINT NOT NULL,
    "resource_id" BIGINT NOT NULL,
    "borrower_id" BIGINT NOT NULL,
    "issued_by_id" BIGINT NOT NULL,
    "returned_to_id" BIGINT,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_at" TIMESTAMPTZ(6) NOT NULL,
    "returned_at" TIMESTAMPTZ(6),
    "condition_at_return" "resource_condition",
    "status" "loan_status" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "resource_loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issues" (
    "id" BIGSERIAL NOT NULL,
    "reporter_id" BIGINT NOT NULL,
    "building_id" BIGINT NOT NULL,
    "room_id" BIGINT,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "priority" "issue_priority" NOT NULL DEFAULT 'MEDIUM',
    "status" "issue_status" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "resolved_at" TIMESTAMPTZ(6),
    "closed_at" TIMESTAMPTZ(6),

    CONSTRAINT "issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_assignments" (
    "id" BIGSERIAL NOT NULL,
    "issue_id" BIGINT NOT NULL,
    "issue_manager_id" BIGINT NOT NULL,
    "assigned_by_id" BIGINT NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(6),
    "note" TEXT,

    CONSTRAINT "issue_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_updates" (
    "id" BIGSERIAL NOT NULL,
    "issue_id" BIGINT NOT NULL,
    "assignment_id" BIGINT,
    "author_id" BIGINT NOT NULL,
    "status" "issue_status",
    "comment" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_updates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "type" "notification_type" NOT NULL DEFAULT 'INFO',
    "title" VARCHAR(200) NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" BIGSERIAL NOT NULL,
    "actor_id" BIGINT,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" VARCHAR(100),
    "details" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "user_roles_role_id_idx" ON "user_roles"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "buildings_name_key" ON "buildings"("name");

-- CreateIndex
CREATE UNIQUE INDEX "buildings_code_key" ON "buildings"("code");

-- CreateIndex
CREATE INDEX "batches_building_id_idx" ON "batches"("building_id");

-- CreateIndex
CREATE UNIQUE INDEX "batches_building_id_code_key" ON "batches"("building_id", "code");

-- CreateIndex
CREATE INDEX "rooms_building_id_status_idx" ON "rooms"("building_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_building_id_code_key" ON "rooms"("building_id", "code");

-- CreateIndex
CREATE INDEX "user_batch_memberships_batch_id_idx" ON "user_batch_memberships"("batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_batch_memberships_user_id_batch_id_key" ON "user_batch_memberships"("user_id", "batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_terms_code_key" ON "academic_terms"("code");

-- CreateIndex
CREATE INDEX "academic_terms_starts_on_ends_on_idx" ON "academic_terms"("starts_on", "ends_on");

-- CreateIndex
CREATE INDEX "timetables_academic_term_id_idx" ON "timetables"("academic_term_id");

-- CreateIndex
CREATE UNIQUE INDEX "timetables_batch_id_academic_term_id_key" ON "timetables"("batch_id", "academic_term_id");

-- CreateIndex
CREATE INDEX "timetable_uploads_timetable_id_uploaded_at_idx" ON "timetable_uploads"("timetable_id", "uploaded_at");

-- CreateIndex
CREATE INDEX "timetable_uploads_uploaded_by_id_idx" ON "timetable_uploads"("uploaded_by_id");

-- CreateIndex
CREATE INDEX "timetable_upload_rows_upload_id_status_idx" ON "timetable_upload_rows"("upload_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_upload_rows_upload_id_row_number_key" ON "timetable_upload_rows"("upload_id", "row_number");

-- CreateIndex
CREATE INDEX "timetable_versions_timetable_id_status_idx" ON "timetable_versions"("timetable_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_versions_timetable_id_version_no_key" ON "timetable_versions"("timetable_id", "version_no");

-- CreateIndex
CREATE INDEX "lectures_room_id_academic_term_id_weekday_start_time_end_ti_idx" ON "lectures"("room_id", "academic_term_id", "weekday", "start_time", "end_time");

-- CreateIndex
CREATE INDEX "lectures_timetable_version_id_idx" ON "lectures"("timetable_version_id");

-- CreateIndex
CREATE INDEX "lectures_lecturer_id_weekday_idx" ON "lectures"("lecturer_id", "weekday");

-- CreateIndex
CREATE INDEX "room_requests_requester_id_status_idx" ON "room_requests"("requester_id", "status");

-- CreateIndex
CREATE INDEX "room_requests_building_id_request_date_status_idx" ON "room_requests"("building_id", "request_date", "status");

-- CreateIndex
CREATE INDEX "room_allocations_room_id_allocation_date_status_idx" ON "room_allocations"("room_id", "allocation_date", "status");

-- CreateIndex
CREATE INDEX "room_allocations_room_request_id_idx" ON "room_allocations"("room_request_id");

-- CreateIndex
CREATE INDEX "room_request_history_room_request_id_created_at_idx" ON "room_request_history"("room_request_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "resource_categories_name_key" ON "resource_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "resources_asset_tag_key" ON "resources"("asset_tag");

-- CreateIndex
CREATE UNIQUE INDEX "resources_serial_number_key" ON "resources"("serial_number");

-- CreateIndex
CREATE INDEX "resources_category_id_status_idx" ON "resources"("category_id", "status");

-- CreateIndex
CREATE INDEX "resources_building_id_status_idx" ON "resources"("building_id", "status");

-- CreateIndex
CREATE INDEX "resource_requests_requester_id_status_idx" ON "resource_requests"("requester_id", "status");

-- CreateIndex
CREATE INDEX "resource_requests_requested_from_due_at_idx" ON "resource_requests"("requested_from", "due_at");

-- CreateIndex
CREATE INDEX "resource_request_items_resource_id_idx" ON "resource_request_items"("resource_id");

-- CreateIndex
CREATE UNIQUE INDEX "resource_request_items_resource_request_id_resource_id_key" ON "resource_request_items"("resource_request_id", "resource_id");

-- CreateIndex
CREATE INDEX "resource_loans_borrower_id_status_idx" ON "resource_loans"("borrower_id", "status");

-- CreateIndex
CREATE INDEX "resource_loans_resource_id_status_idx" ON "resource_loans"("resource_id", "status");

-- CreateIndex
CREATE INDEX "resource_loans_due_at_status_idx" ON "resource_loans"("due_at", "status");

-- CreateIndex
CREATE INDEX "issues_building_id_status_priority_idx" ON "issues"("building_id", "status", "priority");

-- CreateIndex
CREATE INDEX "issues_reporter_id_created_at_idx" ON "issues"("reporter_id", "created_at");

-- CreateIndex
CREATE INDEX "issue_assignments_issue_id_assigned_at_idx" ON "issue_assignments"("issue_id", "assigned_at");

-- CreateIndex
CREATE INDEX "issue_assignments_issue_manager_id_ended_at_idx" ON "issue_assignments"("issue_manager_id", "ended_at");

-- CreateIndex
CREATE INDEX "issue_updates_issue_id_created_at_idx" ON "issue_updates"("issue_id", "created_at");

-- CreateIndex
CREATE INDEX "issue_updates_assignment_id_idx" ON "issue_updates"("assignment_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_is_read_created_at_idx" ON "notifications"("user_id", "is_read", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_actor_id_created_at_idx" ON "activity_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_entity_type_entity_id_idx" ON "activity_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs"("created_at");

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batches" ADD CONSTRAINT "batches_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_batch_memberships" ADD CONSTRAINT "user_batch_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_batch_memberships" ADD CONSTRAINT "user_batch_memberships_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetables" ADD CONSTRAINT "timetables_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetables" ADD CONSTRAINT "timetables_academic_term_id_fkey" FOREIGN KEY ("academic_term_id") REFERENCES "academic_terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_uploads" ADD CONSTRAINT "timetable_uploads_timetable_id_fkey" FOREIGN KEY ("timetable_id") REFERENCES "timetables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_uploads" ADD CONSTRAINT "timetable_uploads_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_upload_rows" ADD CONSTRAINT "timetable_upload_rows_upload_id_fkey" FOREIGN KEY ("upload_id") REFERENCES "timetable_uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_versions" ADD CONSTRAINT "timetable_versions_timetable_id_fkey" FOREIGN KEY ("timetable_id") REFERENCES "timetables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_versions" ADD CONSTRAINT "timetable_versions_upload_id_fkey" FOREIGN KEY ("upload_id") REFERENCES "timetable_uploads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_timetable_version_id_fkey" FOREIGN KEY ("timetable_version_id") REFERENCES "timetable_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_academic_term_id_fkey" FOREIGN KEY ("academic_term_id") REFERENCES "academic_terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_lecturer_id_fkey" FOREIGN KEY ("lecturer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_requests" ADD CONSTRAINT "room_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_requests" ADD CONSTRAINT "room_requests_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_requests" ADD CONSTRAINT "room_requests_requested_room_id_fkey" FOREIGN KEY ("requested_room_id") REFERENCES "rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_requests" ADD CONSTRAINT "room_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_allocations" ADD CONSTRAINT "room_allocations_room_request_id_fkey" FOREIGN KEY ("room_request_id") REFERENCES "room_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_allocations" ADD CONSTRAINT "room_allocations_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_allocations" ADD CONSTRAINT "room_allocations_finalized_by_id_fkey" FOREIGN KEY ("finalized_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_request_history" ADD CONSTRAINT "room_request_history_room_request_id_fkey" FOREIGN KEY ("room_request_id") REFERENCES "room_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_request_history" ADD CONSTRAINT "room_request_history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "resource_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_requests" ADD CONSTRAINT "resource_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_requests" ADD CONSTRAINT "resource_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_request_items" ADD CONSTRAINT "resource_request_items_resource_request_id_fkey" FOREIGN KEY ("resource_request_id") REFERENCES "resource_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_request_items" ADD CONSTRAINT "resource_request_items_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_loans" ADD CONSTRAINT "resource_loans_resource_request_item_id_fkey" FOREIGN KEY ("resource_request_item_id") REFERENCES "resource_request_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_loans" ADD CONSTRAINT "resource_loans_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_loans" ADD CONSTRAINT "resource_loans_borrower_id_fkey" FOREIGN KEY ("borrower_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_loans" ADD CONSTRAINT "resource_loans_issued_by_id_fkey" FOREIGN KEY ("issued_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_loans" ADD CONSTRAINT "resource_loans_returned_to_id_fkey" FOREIGN KEY ("returned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_assignments" ADD CONSTRAINT "issue_assignments_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_assignments" ADD CONSTRAINT "issue_assignments_issue_manager_id_fkey" FOREIGN KEY ("issue_manager_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_assignments" ADD CONSTRAINT "issue_assignments_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_updates" ADD CONSTRAINT "issue_updates_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_updates" ADD CONSTRAINT "issue_updates_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "issue_assignments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_updates" ADD CONSTRAINT "issue_updates_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
