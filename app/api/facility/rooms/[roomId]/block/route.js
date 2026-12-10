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

    const payload = await request.json();
    const reason = typeof payload?.reason === "string" ? payload.reason.trim() : "";
    if (reason.length < 8 || reason.length > 1000) {
      return NextResponse.json({ error: "Enter a reason of 8 to 1,000 characters." }, { status: 400 });
    }

    const officerId = BigInt(user.id);
    const result = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({
        where: { id: roomId },
        select: { id: true, name: true, code: true, status: true },
      });
      if (!room) return { error: "Room not found.", statusCode: 404 };
      if (room.status === "RETIRED") {
        return { error: "Retired rooms cannot be blocked.", statusCode: 409 };
      }
      if (room.status === "UNAVAILABLE") {
        return { error: "This room is already marked unavailable.", statusCode: 409 };
      }

      const updated = await tx.room.updateMany({
        where: { id: roomId, status: room.status },
        data: { status: "UNAVAILABLE" },
      });
      if (updated.count !== 1) {
        return { error: "The room status changed. Refresh and try again.", statusCode: 409 };
      }

      await tx.activityLog.create({
        data: {
          actorId: officerId,
          action: "Blocked room",
          entityType: "ROOM",
          entityId: roomId.toString(),
          details: { reason, previousStatus: room.status, roomName: room.name, roomCode: room.code },
        },
      });
      return { room: { id: room.id.toString(), name: room.name, code: room.code } };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }

    return NextResponse.json({ message: "Room marked unavailable.", room: result.room });
  } catch (error) {
    console.error("Room block failed.", { code: error?.code ?? "UNKNOWN" });
    return NextResponse.json({ error: "The room could not be marked unavailable." }, { status: 500 });
  }
}
