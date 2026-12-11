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
  error.code = "ROOM_REQUEST_CONFLICT";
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
      return NextResponse.json({ error: "Invalid room request." }, { status: 400 });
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
    const roomId = payload.roomId === undefined ? null : parseId(String(payload.roomId));
    const note = typeof payload.note === "string" ? payload.note.trim() : "";
    if (!['ALLOCATE', 'REJECT'].includes(action) || note.length > 1000) {
      return NextResponse.json({ error: "Choose allocate or reject and provide a note under 1,000 characters." }, { status: 400 });
    }
    if (action === "ALLOCATE" && payload.roomId !== undefined && roomId === null) {
      return NextResponse.json({ error: "Invalid room." }, { status: 400 });
    }

    const officerId = BigInt(user.id);
    const result = await prisma.$transaction(async (tx) => {
      const roomRequest = await tx.roomRequest.findUnique({
        where: { id: requestId },
        select: {
          id: true,
          buildingId: true,
          requestedRoomId: true,
          requestDate: true,
          startTime: true,
          endTime: true,
          status: true,
        },
      });
      if (!roomRequest) return { error: "Room request not found.", statusCode: 404 };
      if (roomRequest.status !== "PENDING") {
        return { error: "This room request has already been processed.", statusCode: 409 };
      }

      const nextStatus = action === "ALLOCATE" ? "ALLOCATED" : "REJECTED";
      let allocatedRoom = null;
      if (action === "ALLOCATE") {
        const selectedRoomId = roomId ?? roomRequest.requestedRoomId;
        if (!selectedRoomId) {
          return { error: "Select an available room for this request.", statusCode: 400 };
        }

        await tx.$queryRaw`SELECT id FROM rooms WHERE id = ${selectedRoomId} FOR UPDATE`;
        allocatedRoom = await tx.room.findUnique({
          where: { id: selectedRoomId },
          select: { id: true, name: true, code: true, buildingId: true, status: true },
        });
        if (!allocatedRoom || allocatedRoom.buildingId !== roomRequest.buildingId || allocatedRoom.status !== "AVAILABLE") {
          return { error: "The selected room is missing, unavailable, or in a different building.", statusCode: 409 };
        }

        const conflict = await tx.roomAllocation.findFirst({
          where: {
            roomId: selectedRoomId,
            allocationDate: roomRequest.requestDate,
            status: "CONFIRMED",
            startTime: { lt: roomRequest.endTime },
            endTime: { gt: roomRequest.startTime },
          },
          select: { id: true },
        });
        if (conflict) {
          return { error: "The selected room already has a confirmed allocation during that time.", statusCode: 409 };
        }

        const calendarWeekday = roomRequest.requestDate.getUTCDay();
        const weekdayValues = calendarWeekday === 0 ? [0, 7] : [calendarWeekday];
        const lectureConflict = await tx.lecture.findFirst({
          where: {
            roomId: selectedRoomId,
            weekday: { in: weekdayValues },
            startTime: { lt: roomRequest.endTime },
            endTime: { gt: roomRequest.startTime },
            timetableVersion: { is: { status: "PUBLISHED" } },
            academicTerm: { is: { isActive: true } },
          },
          select: { id: true },
        });
        if (lectureConflict) {
          return { error: "The selected room has a published lecture during that time.", statusCode: 409 };
        }
      }

      const reviewedAt = new Date();
      const claimed = await tx.roomRequest.updateMany({
        where: { id: requestId, status: "PENDING" },
        data: { status: nextStatus, reviewedById: officerId, reviewedAt, reviewNote: note || null },
      });
      if (claimed.count !== 1) {
        return { error: "This room request was updated by another user.", statusCode: 409 };
      }

      if (action === "ALLOCATE") {
        await tx.roomAllocation.create({
          data: {
            roomRequestId: requestId,
            roomId: allocatedRoom.id,
            finalizedById: officerId,
            allocationDate: roomRequest.requestDate,
            startTime: roomRequest.startTime,
            endTime: roomRequest.endTime,
            status: "CONFIRMED",
            notes: note || null,
          },
        });
      }

      await tx.roomRequestHistory.create({
        data: {
          roomRequestId: requestId,
          actorId: officerId,
          oldStatus: "PENDING",
          newStatus: nextStatus,
          note: note || null,
        },
      });
      await tx.activityLog.create({
        data: {
          actorId: officerId,
          action: action === "ALLOCATE" ? "Allocated room request" : "Rejected room request",
          entityType: "ROOM_REQUEST",
          entityId: requestId.toString(),
          details: {
            status: nextStatus,
            note: note || null,
            roomId: allocatedRoom?.id.toString() ?? null,
          },
        },
      });
      return { status: nextStatus, room: allocatedRoom ? { name: allocatedRoom.name, code: allocatedRoom.code } : null };
    }, { maxWait: 5_000, timeout: 10_000 });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }
    return NextResponse.json({
      message: action === "ALLOCATE" ? `Room request allocated to ${result.room.name}.` : "Room request rejected.",
      status: result.status,
      room: result.room,
    });
  } catch (error) {
    if (error?.code === "ROOM_REQUEST_CONFLICT" || error?.code === "P2034") {
      return NextResponse.json({ error: error.message || "The room request conflicts with another update." }, { status: 409 });
    }
    console.error("Room request processing failed.", { code: error?.code ?? "UNKNOWN" });
    return NextResponse.json({ error: "The room request could not be processed." }, { status: 500 });
  }
}
