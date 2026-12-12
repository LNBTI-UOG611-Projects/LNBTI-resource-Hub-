
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma.js";
import { getAuthenticatedUser } from "../../../../lib/auth/session.js";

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

function isLecturer(user) {
  return user?.roles?.some(
    (role) => String(role).toUpperCase() === "LECTURER"
  );
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export async function GET(request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return jsonResponse({ error: "Please log in first." }, 401);
    }

    if (!isLecturer(user)) {
      return jsonResponse({ error: "Lecturer access only." }, 403);
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return jsonResponse(
        { error: "Valid startDate and endDate are required." },
        400
      );
    }

    if (endDate < startDate) {
      return jsonResponse(
        { error: "endDate must not be before startDate." },
        400
      );
    }

    const [rooms, allocations] = await Promise.all([
      prisma.room.findMany({
        select: {
          id: true,
          name: true,
          code: true,
          status: true,
          building: {
            select: { name: true },
          },
        },
      }),

      prisma.roomAllocation.findMany({
        where: {
          allocationDate: {
            gte: new Date(`${startDate}T00:00:00.000Z`),
            lte: new Date(`${endDate}T00:00:00.000Z`),
          },
          status: "CONFIRMED",
        },
        select: {
          id: true,
          roomId: true,
          allocationDate: true,
          startTime: true,
          endTime: true,
          room: {
            select: {
              name: true,
              code: true,
            },
          },
        },
      }),
    ]);

    return jsonResponse({ rooms, allocations });
  } catch (error) {
    console.error("Lecturer room status error:", error);

    return jsonResponse(
      { error: "Failed to fetch room status." },
      500
    );
  }
}
