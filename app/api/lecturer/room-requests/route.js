
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma.js";
import { getAuthenticatedUser } from "../../../../lib/auth/session.js";

const REQUEST_TYPES = ["LECTURE", "EVENT", "SPECIAL"];

function jsonResponse(data, status = 200) {
  return NextResponse.json(
    JSON.parse(
      JSON.stringify(data, (_, value) =>
        typeof value === "bigint" ? value.toString() : value
      )
    ),
    { status }
  );
}

function isValidTime(value) {
  return (
    typeof value === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
  );
}

function timeToDate(value) {
  return new Date(`1970-01-01T${value}:00.000Z`);
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function isLecturer(user) {
  return user?.roles?.some(
    (role) => String(role).toUpperCase() === "LECTURER"
  );
}

// ==========================================
// GET: LOAD LECTURER REQUESTS AND BUILDINGS
// ==========================================

export async function GET() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return jsonResponse(
        { message: "Please log in first." },
        401
      );
    }

    if (!isLecturer(user)) {
      return jsonResponse(
        { message: "Lecturer access only." },
        403
      );
    }

    const [requests, buildings] = await Promise.all([
      // Explicitly select existing database columns.
      prisma.roomRequest.findMany({
        where: {
          requesterId: BigInt(user.id),
        },

        select: {
          id: true,
          requesterId: true,
          buildingId: true,
          requestedRoomId: true,
          requestDate: true,
          startTime: true,
          endTime: true,
          participants: true,
          purpose: true,
          status: true,
          reviewedById: true,
          reviewedAt: true,
          reviewNote: true,
          createdAt: true,
          updatedAt: true,

          building: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },

          requestedRoom: {
            select: {
              id: true,
              name: true,
              code: true,
              capacity: true,
            },
          },
        },

        orderBy: {
          createdAt: "desc",
        },
      }),

      // Load active buildings and their rooms.
      prisma.building.findMany({
        where: {
          isActive: true,
        },

        select: {
          id: true,
          name: true,
          code: true,

          rooms: {
            select: {
              id: true,
              name: true,
              code: true,
              capacity: true,
              status: true,
            },

            orderBy: {
              name: "asc",
            },
          },
        },

        orderBy: {
          name: "asc",
        },
      }),
    ]);

    return jsonResponse({
      requests,
      buildings,
    });

  } catch (error) {
    console.error(
      "Lecturer room request GET error:",
      error
    );

    return jsonResponse(
      { message: "Unable to load room requests." },
      500
    );
  }
}

// ==========================================
// POST: SUBMIT LECTURER ROOM REQUEST
// TEMPORARILY DISABLED UNTIL DB IS UPDATED
// ==========================================

export async function POST(request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return jsonResponse(
        { message: "Please log in first." },
        401
      );
    }

    if (!isLecturer(user)) {
      return jsonResponse(
        { message: "Lecturer access only." },
        403
      );
    }

    const body = await request.json();

    const {
      buildingId,
      requestedRoomId,
      requestType,
      requestDate,
      startTime,
      endTime,
      participants,
      purpose,
      additionalDetails,
    } = body;

    // Validate request type.
    if (!REQUEST_TYPES.includes(requestType)) {
      return jsonResponse(
        { message: "Please select a valid request type." },
        400
      );
    }

    // Validate building ID.
    if (
      !buildingId ||
      !/^\d+$/.test(String(buildingId))
    ) {
      return jsonResponse(
        { message: "Please select a valid building." },
        400
      );
    }

    // Validate date.
    if (!isValidDate(requestDate)) {
      return jsonResponse(
        { message: "Please select a valid request date." },
        400
      );
    }

    // Validate times.
    if (
      !isValidTime(startTime) ||
      !isValidTime(endTime)
    ) {
      return jsonResponse(
        { message: "Please enter valid start and end times." },
        400
      );
    }

    const start = timeToDate(startTime);
    const end = timeToDate(endTime);

    if (end <= start) {
      return jsonResponse(
        { message: "End time must be later than start time." },
        400
      );
    }

    // Campus operating hours: 8 AM - 5 PM.
    const openingTime = timeToDate("08:00");
    const closingTime = timeToDate("17:00");

    if (
      start < openingTime ||
      end > closingTime
    ) {
      return jsonResponse(
        {
          message:
            "Requests must be between 8:00 AM and 5:00 PM.",
        },
        400
      );
    }

    // Validate participants.
    const participantCount = Number(participants);

    if (
      !Number.isInteger(participantCount) ||
      participantCount < 1
    ) {
      return jsonResponse(
        { message: "Please enter a valid participant count." },
        400
      );
    }

    // Validate purpose.
    if (
      typeof purpose !== "string" ||
      !purpose.trim() ||
      purpose.trim().length > 5000
    ) {
      return jsonResponse(
        { message: "Please enter a valid request purpose." },
        400
      );
    }

    // Validate additional details if provided.
    if (
      additionalDetails !== undefined &&
      additionalDetails !== null &&
      (
        typeof additionalDetails !== "object" ||
        Array.isArray(additionalDetails)
      )
    ) {
      return jsonResponse(
        { message: "Invalid additional request details." },
        400
      );
    }

    // Check active building.
    const building = await prisma.building.findFirst({
      where: {
        id: BigInt(buildingId),
        isActive: true,
      },

      select: {
        id: true,
      },
    });

    if (!building) {
      return jsonResponse(
        { message: "Selected building is not available." },
        400
      );
    }

    // Preferred room is optional.
    let preferredRoomId = null;

    if (
      requestedRoomId !== null &&
      requestedRoomId !== undefined &&
      requestedRoomId !== ""
    ) {
      if (!/^\d+$/.test(String(requestedRoomId))) {
        return jsonResponse(
          { message: "Invalid preferred room." },
          400
        );
      }

      preferredRoomId = BigInt(requestedRoomId);

      const room = await prisma.room.findFirst({
        where: {
          id: preferredRoomId,
          buildingId: building.id,
          status: "AVAILABLE",
        },

        select: {
          id: true,
          capacity: true,
        },
      });

      if (!room) {
        return jsonResponse(
          {
            message:
              "The selected room is not available in this building.",
          },
          400
        );
      }

      if (room.capacity < participantCount) {
        return jsonResponse(
          {
            message:
              "The selected room cannot accommodate all participants.",
          },
          400
        );
      }
    }

    // Database submission is temporarily disabled.
    // The current database does not yet contain:
    // request_type, additional_details, HOD review fields,
    // Registrar review fields, or the new workflow statuses.

    return jsonResponse(
      {
        message:
          "Your request details are valid, but submission is temporarily unavailable until the database workflow is updated. No request has been saved.",
      },
      503
    );

  } catch (error) {
    console.error(
      "Lecturer room request POST error:",
      error
    );

    return jsonResponse(
      { message: "Unable to submit the room request." },
      500
    );
  }
}
