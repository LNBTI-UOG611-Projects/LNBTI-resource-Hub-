import { NextResponse } from "next/server";
import { requireFacilityOfficer } from "../../../../../lib/auth/facility-officer.js";
import { sameOriginFailure } from "../../../../../lib/auth/authorization.js";
import { prisma } from "../../../../../lib/prisma.js";

const MAX_BIGINT = 9_223_372_036_854_775_807n;

function parseId(value) {
  if (typeof value !== "string" || !/^[1-9]\d{0,18}$/.test(value)) return null;
  const id = BigInt(value);
  return id <= MAX_BIGINT ? id : null;
}

function conflictError(message) {
  const error = new Error(message);
  error.code = "RESOURCE_REQUEST_CONFLICT";
  return error;
}

export async function PATCH(request, context) {
  const originError = sameOriginFailure(request);
  if (originError) return originError;

  const { user, response } = await requireFacilityOfficer();
  if (response) return response;

  try {
    const { requestId: rawRequestId } = await context.params;
    const requestId = parseId(rawRequestId);
    if (requestId === null) {
      return NextResponse.json({ error: "Invalid resource request." }, { status: 400 });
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

    const action = payload.action;
    const note = typeof payload.note === "string" ? payload.note.trim() : "";
    if (!['APPROVE', 'REJECT'].includes(action) || note.length > 1000) {
      return NextResponse.json({ error: "Choose approve or reject and provide a note under 1,000 characters." }, { status: 400 });
    }

    const officerId = BigInt(user.id);
    const result = await prisma.$transaction(async (tx) => {
      const resourceRequest = await tx.resourceRequest.findUnique({
        where: { id: requestId },
        select: {
          id: true,
          status: true,
          items: {
            select: {
              id: true,
              assignedAt: true,
              resource: { select: { id: true, status: true } },
            },
          },
        },
      });
      if (!resourceRequest) return { error: "Resource request not found.", statusCode: 404 };
      if (resourceRequest.status !== "PENDING") {
        return { error: "This resource request has already been processed.", statusCode: 409 };
      }

      const nextStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
      const reviewedAt = new Date();

      if (action === "APPROVE") {
        if (resourceRequest.items.length === 0) {
          return { error: "This request has no resource items to approve.", statusCode: 409 };
        }
        if (resourceRequest.items.some((item) => item.assignedAt || item.resource.status !== "AVAILABLE")) {
          return { error: "One or more requested resources are no longer available.", statusCode: 409 };
        }
      }

      const claimed = await tx.resourceRequest.updateMany({
        where: { id: requestId, status: "PENDING" },
        data: { status: nextStatus, reviewedById: officerId, reviewedAt, reviewNote: note || null },
      });
      if (claimed.count !== 1) {
        return { error: "This resource request was updated by another user.", statusCode: 409 };
      }

      if (action === "APPROVE") {
        for (const item of resourceRequest.items) {
          const reserved = await tx.resource.updateMany({
            where: { id: item.resource.id, status: "AVAILABLE" },
            data: { status: "RESERVED" },
          });
          if (reserved.count !== 1) {
            throw conflictError("A requested resource was reserved concurrently.");
          }
        }
        await tx.resourceRequestItem.updateMany({
          where: { resourceRequestId: requestId, assignedAt: null },
          data: { assignedAt: reviewedAt },
        });
      }

      await tx.activityLog.create({
        data: {
          actorId: officerId,
          action: action === "APPROVE" ? "Approved resource request" : "Rejected resource request",
          entityType: "RESOURCE_REQUEST",
          entityId: requestId.toString(),
          details: { status: nextStatus, note: note || null, resourceCount: resourceRequest.items.length },
        },
      });
      return { status: nextStatus };
    }, { maxWait: 5_000, timeout: 10_000 });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }
    return NextResponse.json({ message: `Resource request ${result.status.toLowerCase()}.`, status: result.status });
  } catch (error) {
    if (error?.code === "RESOURCE_REQUEST_CONFLICT" || error?.code === "P2034") {
      return NextResponse.json({ error: error.message || "A requested resource was reserved concurrently." }, { status: 409 });
    }
    console.error("Resource request processing failed.", { code: error?.code ?? "UNKNOWN" });
    return NextResponse.json({ error: "The resource request could not be processed." }, { status: 500 });
  }
}
