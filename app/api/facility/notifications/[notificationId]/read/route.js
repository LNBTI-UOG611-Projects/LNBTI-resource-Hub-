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
    const { notificationId: rawNotificationId } = await context.params;
    const notificationId = parseId(rawNotificationId);
    if (notificationId === null) {
      return NextResponse.json({ error: "Invalid notification." }, { status: 400 });
    }

    const userId = BigInt(user.id);
    const notification = await prisma.notification.findFirst({
      where: { id: notificationId, userId },
      select: { id: true, isRead: true },
    });
    if (!notification) {
      return NextResponse.json({ error: "Notification not found." }, { status: 404 });
    }

    if (!notification.isRead) {
      await prisma.notification.updateMany({
        where: { id: notificationId, userId, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
    }

    return NextResponse.json({ message: "Notification marked as read.", isRead: true });
  } catch (error) {
    console.error("Notification update failed.", { code: error?.code ?? "UNKNOWN" });
    return NextResponse.json({ error: "The notification could not be updated." }, { status: 500 });
  }
}
