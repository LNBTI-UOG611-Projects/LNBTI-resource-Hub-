import { NextResponse } from "next/server";
import { requireFacilityOfficer } from "../../../../../lib/auth/facility-officer.js";
import { sameOriginFailure } from "../../../../../lib/auth/authorization.js";
import { prisma } from "../../../../../lib/prisma.js";

const MAX_BIGINT = 9_223_372_036_854_775_807n;
const EDITABLE_STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS"];
const ALLOWED_UPDATES = ["ASSIGNED", "IN_PROGRESS", "RESOLVED"];
const ALLOWED_TRANSITIONS = {
  OPEN: ["ASSIGNED", "IN_PROGRESS"],
  ASSIGNED: ["IN_PROGRESS"],
  IN_PROGRESS: ["IN_PROGRESS", "RESOLVED"],
};

function parseId(value) {
  if (typeof value !== "string" || !/^[1-9]\d{0,18}$/.test(value)) return null;
  const id = BigInt(value);
  return id <= MAX_BIGINT ? id : null;
}

export async function POST(request, context) {
  const originError = sameOriginFailure(request);
  if (originError) return originError;

  const { user, response } = await requireFacilityOfficer();
  if (response) return response;

  try {
    const { issueId: rawIssueId } = await context.params;
    const issueId = parseId(rawIssueId);
    if (issueId === null) {
      return NextResponse.json({ error: "Invalid issue." }, { status: 400 });
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const status = typeof payload?.status === "string" ? payload.status : "";
    const comment = typeof payload?.comment === "string" ? payload.comment.trim() : "";
    if (!ALLOWED_UPDATES.includes(status)) {
      return NextResponse.json({ error: "Choose a supported repair status." }, { status: 400 });
    }
    if (comment.length > 2000 || (status === "RESOLVED" && comment.length < 8)) {
      return NextResponse.json({ error: "Add completion details of at least 8 characters (up to 2,000)." }, { status: 400 });
    }

    const officerId = BigInt(user.id);
    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.issueAssignment.findFirst({
        where: { issueId, facilityOfficerId: officerId, endedAt: null },
        select: {
          id: true,
          issue: { select: { id: true, status: true } },
        },
      });
      if (!assignment) return { error: "This issue is not assigned to your account.", statusCode: 404 };
      if (!EDITABLE_STATUSES.includes(assignment.issue.status)) {
        return { error: "This issue is already closed and cannot be updated.", statusCode: 409 };
      }
      if (!ALLOWED_TRANSITIONS[assignment.issue.status]?.includes(status)) {
        return { error: "This repair status transition is not allowed. Refresh the issue and try again.", statusCode: 409 };
      }

      const now = new Date();
      const changed = await tx.issue.updateMany({
        where: { id: issueId, status: assignment.issue.status },
        data: { status, resolvedAt: status === "RESOLVED" ? now : null },
      });
      if (changed.count !== 1) {
        return { error: "This issue was updated by another user. Refresh and try again.", statusCode: 409 };
      }
      const entry = await tx.issueUpdate.create({
        data: {
          issueId,
          assignmentId: assignment.id,
          authorId: officerId,
          status,
          comment: comment || `Repair status updated to ${status.toLowerCase().replaceAll("_", " ")}.`,
        },
        select: { id: true, status: true, comment: true, createdAt: true },
      });
      await tx.activityLog.create({
        data: {
          actorId: officerId,
          action: status === "RESOLVED" ? "Completed repair" : "Updated repair status",
          entityType: "ISSUE",
          entityId: issueId.toString(),
          details: { status, comment: entry.comment },
        },
      });
      return { entry };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }

    return NextResponse.json({
      message: status === "RESOLVED" ? "Repair completion recorded." : "Repair status updated.",
      update: {
        id: result.entry.id.toString(),
        status: result.entry.status,
        comment: result.entry.comment,
        createdAt: result.entry.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Facility issue update failed.", { code: error?.code ?? "UNKNOWN" });
    return NextResponse.json({ error: "The repair update could not be saved." }, { status: 500 });
  }
}
