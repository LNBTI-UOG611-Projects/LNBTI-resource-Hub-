import { NextResponse } from "next/server";
import { requireFacilityOfficer } from "../../../../../../lib/auth/facility-officer.js";
import { sameOriginFailure } from "../../../../../../lib/auth/authorization.js";
import { prisma } from "../../../../../../lib/prisma.js";

const MAX_BIGINT = 9_223_372_036_854_775_807n;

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
    const { roomId: rawRoomId } = await context.params;
    const roomId = parseId(rawRoomId);
    if (roomId === null) {
      return NextResponse.json({ error: "Invalid room." }, { status: 400 });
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

    const action = payload.action ?? "BLOCK";
    const reason = typeof payload?.reason === "string" ? payload.reason.trim() : "";
    if (!['BLOCK', 'UNBLOCK'].includes(action) || reason.length < 8 || reason.length > 1000) {
      return NextResponse.json({ error: "Enter a reason of 8 to 1,000 characters." }, { status: 400 });
    }

    const officerId = BigInt(user.id);
    const result = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({
        where: { id: roomId },
        select: { id: true, name: true, code: true, status: true },
      });
      if (!room) return { error: "Room not found.", statusCode: 404 };
      let nextStatus;
      let actionName;
      if (action === "BLOCK") {
        if (room.status !== "AVAILABLE") {
          return { error: "Only available rooms can be temporarily blocked.", statusCode: 409 };
        }
        nextStatus = "UNAVAILABLE";
        actionName = "Blocked room";
      } else {
        if (room.status !== "UNAVAILABLE") {
          return { error: "This room is not currently unavailable.", statusCode: 409 };
        }
        const latestAvailabilityChange = await tx.activityLog.findFirst({
          where: {
            entityType: "ROOM",
            entityId: roomId.toString(),
            action: { in: ["Blocked room", "Restored room availability"] },
          },
          orderBy: { createdAt: "desc" },
          select: { action: true, details: true },
        });
        if (
          latestAvailabilityChange?.action !== "Blocked room" ||
          latestAvailabilityChange.details?.previousStatus !== "AVAILABLE"
        ) {
          return { error: "This room was not blocked by the Facility Officer workflow and cannot be restored here.", statusCode: 409 };
        }
        nextStatus = "AVAILABLE";
        actionName = "Restored room availability";
      }

      const expectedStatus = action === "BLOCK" ? "AVAILABLE" : "UNAVAILABLE";
      const updated = await tx.room.updateMany({
        where: { id: roomId, status: expectedStatus },
        data: { status: nextStatus },
      });
      if (updated.count !== 1) {
        return { error: "The room status changed. Refresh and try again.", statusCode: 409 };
      }

      await tx.activityLog.create({
        data: {
          actorId: officerId,
          action: actionName,
          entityType: "ROOM",
          entityId: roomId.toString(),
          details: { reason, previousStatus: room.status, status: nextStatus, roomName: room.name, roomCode: room.code },
        },
      });
      return { room: { id: room.id.toString(), name: room.name, code: room.code, status: nextStatus } };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }

    return NextResponse.json({
      message: action === "BLOCK" ? "Room marked unavailable." : "Room marked available.",
      room: result.room,
    });
  } catch (error) {
    console.error("Room block failed.", { code: error?.code ?? "UNKNOWN" });
    return NextResponse.json({ error: "The room could not be marked unavailable." }, { status: 500 });
  }
}
