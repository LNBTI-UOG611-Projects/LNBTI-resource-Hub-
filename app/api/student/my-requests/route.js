
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma.js";
import { getAuthenticatedUser } from "../../../../lib/auth/session.js";

export const dynamic = "force-dynamic";

function isStudent(user) {
  return user?.roles?.some(
    (role) => String(role).toLowerCase() === "student"
  );
}

function dateOnly(value) {
  if (!value) return null;
  return new Date(value).toISOString().slice(0, 10);
}

function timeOnly(value) {
  if (!value) return null;
  return new Date(value).toISOString().slice(11, 16);
}

function toISOString(value) {
  return value ? new Date(value).toISOString() : null;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 }
      );
    }

    if (!isStudent(user)) {
      return NextResponse.json(
        { error: "Student access required." },
        { status: 403 }
      );
    }

    const studentId = BigInt(user.id);

    const [roomRequests, resourceRequests] = await Promise.all([
      // ROOM REQUESTS
      prisma.roomRequest.findMany({
        where: {
          requesterId: studentId,
        },
        select: {
          id: true,
          status: true,
          requestDate: true,
          startTime: true,
          endTime: true,
          purpose: true,
          participants: true,
          reviewNote: true,
          reviewedAt: true,
          createdAt: true,
          updatedAt: true,

          building: {
            select: {
              id: true,
              name: true,
            },
          },

          requestedRoom: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),

      // RESOURCE BORROWING REQUESTS
      prisma.resourceRequest.findMany({
        where: {
          requesterId: studentId,
        },
        select: {
          id: true,
          status: true,
          requestedFrom: true,
          dueAt: true,
          purpose: true,
          reviewNote: true,
          createdAt: true,

          items: {
            select: {
              id: true,
              assignedAt: true,

              resource: {
                select: {
                  id: true,
                  name: true,
                  assetTag: true,
                  status: true,
                },
              },

              loans: {
                where: {
                  borrowerId: studentId,
                },
                select: {
                  id: true,
                  issuedAt: true,
                  dueAt: true,
                  returnedAt: true,
                  status: true,
                  conditionAtReturn: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
    ]);

    return NextResponse.json({
      roomRequests: roomRequests.map((request) => ({
        id: request.id.toString(),
        status: request.status,
        requestDate: dateOnly(request.requestDate),
        startTime: timeOnly(request.startTime),
        endTime: timeOnly(request.endTime),
        purpose: request.purpose,
        participants: request.participants,
        reviewNote: request.reviewNote,
        reviewedAt: toISOString(request.reviewedAt),
        createdAt: toISOString(request.createdAt),
        updatedAt: toISOString(request.updatedAt),

        building: request.building
          ? {
              id: request.building.id.toString(),
              name: request.building.name,
            }
          : null,

        requestedRoom: request.requestedRoom
          ? {
              id: request.requestedRoom.id.toString(),
              name: request.requestedRoom.name,
              code: request.requestedRoom.code,
            }
          : null,
      })),

      resourceRequests: resourceRequests.map((request) => ({
        id: request.id.toString(),
        status: request.status,
        requestedFrom: toISOString(request.requestedFrom),
        dueAt: toISOString(request.dueAt),
        purpose: request.purpose,
        reviewNote: request.reviewNote,
        createdAt: toISOString(request.createdAt),

        items: request.items.map((item) => ({
          id: item.id.toString(),
          assignedAt: toISOString(item.assignedAt),

          resource: {
            id: item.resource.id.toString(),
            name: item.resource.name,
            assetTag: item.resource.assetTag,
            status: item.resource.status,
          },

          loans: item.loans.map((loan) => ({
            id: loan.id.toString(),
            issuedAt: toISOString(loan.issuedAt),
            dueAt: toISOString(loan.dueAt),
            returnedAt: toISOString(loan.returnedAt),
            status: loan.status,
            conditionAtReturn: loan.conditionAtReturn,
          })),
        })),
      })),

      summary: {
        totalRoomRequests: roomRequests.length,
        totalResourceRequests: resourceRequests.length,
      },
    });
  } catch (error) {
    console.error("Student my-requests GET error:", error);

    return NextResponse.json(
      {
        error: "Unable to load your requests.",
        details:
          process.env.NODE_ENV === "development"
            ? error.message
            : undefined,
      },
      { status: 500 }
    );
  }
}
