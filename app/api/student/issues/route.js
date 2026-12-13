
import { prisma } from "../../../../lib/prisma.js";
import { HttpError, roleRoute } from "../../../../lib/registrar/api.js";
import {
  FACILITY_OFFICER_ROLE_NAME,
  SYSTEM_MANAGER_ROLE_NAME,
} from "../../../../lib/auth/roles.js";

export const dynamic = "force-dynamic";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const MAX_BIGINT = 9_223_372_036_854_775_807n;

function parseId(value) {
  if (
    typeof value !== "string" ||
    !/^[1-9]\d{0,18}$/.test(value)
  ) {
    return null;
  }

  try {
    const id = BigInt(value);
    return id <= MAX_BIGINT ? id : null;
  } catch {
    return null;
  }
}

function formatIssue(issue) {
  return {
    id: issue.id.toString(),
    title: issue.title,
    description: issue.description,
    priority: issue.priority,
    status: issue.status,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
    resolvedAt: issue.resolvedAt?.toISOString() ?? null,
    closedAt: issue.closedAt?.toISOString() ?? null,

    building: {
      id: issue.building.id.toString(),
      name: issue.building.name,
    },

    room: issue.room
      ? {
          id: issue.room.id.toString(),
          name: issue.room.name,
          code: issue.room.code,
        }
      : null,

    updates: issue.updates.map((update) => ({
      id: update.id.toString(),
      status: update.status,
      comment: update.comment,
      createdAt: update.createdAt.toISOString(),
      author: update.author.fullName,
    })),
  };
}

// ==========================================
// GET: LOAD STUDENT ISSUES AND BUILDINGS
// ==========================================

export const GET = roleRoute(
  ["Student"],
  async ({ userId }) => {
    const [buildings, issues] = await Promise.all([
      prisma.building.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          code: true,
          rooms: {
            select: {
              id: true,
              name: true,
              code: true,
            },
            orderBy: { name: "asc" },
          },
        },
        orderBy: { name: "asc" },
      }),

      prisma.issue.findMany({
        where: { reporterId: userId },
        include: {
          building: {
            select: { id: true, name: true },
          },
          room: {
            select: { id: true, name: true, code: true },
          },
          updates: {
            include: {
              author: {
                select: { fullName: true },
              },
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      buildings: buildings.map((building) => ({
        id: building.id.toString(),
        name: building.name,
        code: building.code,
        rooms: building.rooms.map((room) => ({
          id: room.id.toString(),
          name: room.name,
          code: room.code,
        })),
      })),

      issues: issues.map(formatIssue),
    };
  }
);

// ==========================================
// POST: SUBMIT A NEW STUDENT ISSUE
// ==========================================

export const POST = roleRoute(
  ["Student"],
  async ({ request, userId }) => {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new HttpError(400, "Invalid request body.");
    }

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const priority =
      typeof body.priority === "string"
        ? body.priority.toUpperCase()
        : "MEDIUM";

    const buildingId = parseId(body.buildingId);

    if (!title || title.length > 200) {
      throw new HttpError(
        400,
        "Enter an issue title (maximum 200 characters)."
      );
    }

    if (!description || description.length > 10000) {
      throw new HttpError(
        400,
        "Enter an issue description (maximum 10,000 characters)."
      );
    }

    if (!buildingId) {
      throw new HttpError(400, "Choose a valid building.");
    }

    if (!PRIORITIES.includes(priority)) {
      throw new HttpError(400, "Choose a valid priority.");
    }

    const building = await prisma.building.findFirst({
      where: {
        id: buildingId,
        isActive: true,
      },
      select: { id: true },
    });

    if (!building) {
      throw new HttpError(400, "The selected building is unavailable.");
    }

    let roomId = null;

    if (body.roomId !== undefined && body.roomId !== null && body.roomId !== "") {
      roomId = parseId(body.roomId);

      if (!roomId) {
        throw new HttpError(400, "Choose a valid room.");
      }

      const room = await prisma.room.findFirst({
        where: {
          id: roomId,
          buildingId: building.id,
        },
        select: { id: true },
      });

      if (!room) {
        throw new HttpError(
          400,
          "The selected room does not belong to this building."
        );
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const issue = await tx.issue.create({
        data: {
          reporterId: userId,
          buildingId: building.id,
          roomId,
          title,
          description,
          priority,
          status: "OPEN",
        },
        include: {
          building: {
            select: { id: true, name: true },
          },
          room: {
            select: { id: true, name: true, code: true },
          },
          updates: {
            include: {
              author: {
                select: { fullName: true },
              },
            },
          },
        },
      });

      // Notify active Facility Officers who are not System Managers.
      const officers = await tx.user.findMany({
        where: {
          status: "ACTIVE",
          userRoles: {
            some: {
              role: {
                name: FACILITY_OFFICER_ROLE_NAME,
              },
            },
          },
        },
        select: {
          id: true,
          userRoles: {
            select: {
              role: {
                select: { name: true },
              },
            },
          },
        },
      });

      const recipients = officers
        .filter(
          (officer) =>
            !officer.userRoles.some(
              (userRole) =>
                userRole.role.name === SYSTEM_MANAGER_ROLE_NAME
            )
        )
        .map((officer) => ({
          userId: officer.id,
          type: "WARNING",
          title: `New issue reported [issue:${issue.id}]`,
          message: `A student reported "${title}" in ${issue.building.name}. Priority: ${priority}.`,
        }));

      if (recipients.length > 0) {
        await tx.notification.createMany({
          data: recipients,
        });
      }

      return issue;
    });

    return {
      message: "Your issue has been submitted successfully.",
      issue: formatIssue(result),
    };
  }
);
