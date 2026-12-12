import { prisma } from "../../../../lib/prisma.js";
import { HttpError, roleRoute } from "../../../../lib/registrar/api.js";

export const dynamic = "force-dynamic";

// Get notifications belonging to the logged-in Lecturer.
export const GET = roleRoute(["Lecturer"], async ({ userId }) => {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return {
    notifications: notifications.map((notification) => ({
      id: notification.id.toString(),
      type: notification.type,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString(),
      readAt: notification.readAt?.toISOString() ?? null,
    })),
  };
});

// Mark one notification as read, or mark all as read.
export const PATCH = roleRoute(["Lecturer"], async ({ request, userId }) => {
  const body = await request.json().catch(() => null);

  if (body?.all === true) {
    const result = await prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return {
      ok: true,
      updatedCount: result.count,
    };
  }

  if (
    typeof body?.id !== "string" ||
    !/^[1-9]\d*$/.test(body.id)
  ) {
    throw new HttpError(400, "A valid notification ID is required.");
  }

  const id = BigInt(body.id);

  const result = await prisma.notification.updateMany({
    where: {
      id,
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  if (result.count === 0) {
    const existing = await prisma.notification.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new HttpError(404, "Notification not found.");
    }
  }

  return { ok: true };
});
