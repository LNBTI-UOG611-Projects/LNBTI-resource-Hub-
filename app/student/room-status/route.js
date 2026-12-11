// app/api/student/room-status/route.js
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // Adjust import based on your actual prisma client location

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate"); // YYYY-MM-DD
    const endDate = searchParams.get("endDate"); // YYYY-MM-DD

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "startDate and endDate are required" },
        { status: 400 }
      );
    }

    // 1. Fetch all rooms with their status
    const rooms = await prisma.room.findMany({
      select: {
        id: true,
        name: true,
        code: true,
        status: true, // AVAILABLE, MAINTENANCE, etc.
        building: { select: { name: true } },
      },
    });

    // 2. Fetch confirmed allocations within the date range
    const allocations = await prisma.roomAllocation.findMany({
      where: {
        allocationDate: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
        status: "CONFIRMED",
      },
      select: {
        id: true,
        roomId: true,
        allocationDate: true,
        startTime: true,
        endTime: true,
        room: { select: { name: true, code: true } },
      },
    });

    // 3. (Optional) Fetch lectures if you want to keep them in the calendar
    // Assuming you want to keep timetable events as per your requirement.
    // We'll map them as "lecture" type events.

    return NextResponse.json({
      rooms,
      allocations,
    });
  } catch (error) {
    console.error("Error fetching room status:", error);
    return NextResponse.json(
      { error: "Failed to fetch room status" },
      { status: 500 }
    );
  }
}