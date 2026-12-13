
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma.js";
import { getAuthenticatedUser } from "../../../../lib/auth/session.js";

function response(data, status = 200) {
  return NextResponse.json(
    JSON.parse(
      JSON.stringify(data, (_, value) =>
        typeof value === "bigint" ? value.toString() : value
      )
    ),
    { status }
  );
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function getWeekdays(startDate, endDate) {
  const weekdays = new Set();
  const current = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);

  while (current <= end) {
    const day = current.getUTCDay();
    weekdays.add(day === 0 ? 7 : day);
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return [...weekdays];
}

export async function GET(request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return response({ message: "Please log in first." }, 401);
    }

    if (!user.roles.includes("Student")) {
      return response({ message: "Student access only." }, 403);
    }

    const { searchParams } = new URL(request.url);

    const buildingId = searchParams.get("buildingId");
    const roomId = searchParams.get("roomId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!validDate(startDate) || !validDate(endDate)) {
      return response(
        { message: "Please provide valid start and end dates." },
        400
      );
    }

    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T00:00:00.000Z`);

    if (end < start) {
      return response(
        { message: "End date must be after start date." },
        400
      );
    }

    const days = Math.floor((end - start) / 86400000) + 1;

    if (days > 35) {
      return response(
        { message: "Please request a maximum of 35 calendar days." },
        400
      );
    }

    if (buildingId && !/^\d+$/.test(buildingId)) {
      return response({ message: "Invalid building ID." }, 400);
    }

    if (roomId && !/^\d+$/.test(roomId)) {
      return response({ message: "Invalid room ID." }, 400);
    }

    const buildings = await prisma.building.findMany({
      where: {
        isActive: true,
        ...(buildingId ? { id: BigInt(buildingId) } : {}),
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
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });

    const availableRooms = buildings.flatMap((building) =>
      building.rooms.map((room) => ({
        ...room,
        buildingId: building.id,
        buildingName: building.name,
        buildingCode: building.code,
      }))
    );

    const selectedRooms = roomId
      ? availableRooms.filter((room) => room.id.toString() === roomId)
      : availableRooms;

    if (roomId && selectedRooms.length === 0) {
      return response(
        { message: "Room not found in the selected building." },
        404
      );
    }

    const roomIds = selectedRooms.map((room) => room.id);

    if (roomIds.length === 0) {
      return response({
        buildings,
        rooms: [],
        lectures: [],
        allocations: [],
        manualAvailability: [],
        pendingRequests: [],
      });
    }

    const weekdays = getWeekdays(startDate, endDate);

    const [
      lectures,
      allocations,
      manualAvailability,
      pendingRequests,
    ] = await Promise.all([
      // Only lectures from published timetable versions.
      prisma.lecture.findMany({
        where: {
          roomId: { in: roomIds },
          weekday: { in: weekdays },
          timetableVersion: {
            status: "PUBLISHED",
          },
        },
        select: {
          id: true,
          roomId: true,
          subject: true,
          weekday: true,
          startTime: true,
          endTime: true,
          timetableVersionId: true,
        },
      }),

      // Officially confirmed room allocations.
      prisma.roomAllocation.findMany({
        where: {
          roomId: { in: roomIds },
          allocationDate: {
            gte: start,
            lte: end,
          },
          status: "CONFIRMED",
        },
        select: {
          id: true,
          roomId: true,
          allocationDate: true,
          startTime: true,
          endTime: true,
          status: true,
        },
      }),

      // Manual availability and blocking periods.
      prisma.manualRoomAvailability.findMany({
        where: {
          roomId: { in: roomIds },
          date: {
            gte: start,
            lte: end,
          },
          isActive: true,
        },
        select: {
          id: true,
          roomId: true,
          date: true,
          startTime: true,
          endTime: true,
          type: true,
          note: true,
        },
      }),

      // Existing legacy pending/approved requests for preferred rooms.
      // New workflow statuses will be included after the database update.
      prisma.roomRequest.findMany({
        where: {
          requestedRoomId: { in: roomIds },
          requestDate: {
            gte: start,
            lte: end,
          },
          status: {
            in: ["PENDING", "APPROVED"],
          },
        },
        select: {
          id: true,
          requestedRoomId: true,
          requestDate: true,
          startTime: true,
          endTime: true,
          status: true,
        },
      }),
    ]);

    return response({
      buildings,
      rooms: selectedRooms,
      lectures,
      allocations,
      manualAvailability,
      pendingRequests,
      dateRange: {
        startDate,
        endDate,
      },
    });
  } catch (error) {
    console.error("Room availability API error:", error);

    return response(
      { message: "Unable to load room availability." },
      500
    );
  }
}
