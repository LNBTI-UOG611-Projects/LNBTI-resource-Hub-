
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma.js";
import { getAuthenticatedUser } from "../../../../lib/auth/session.js";

export const dynamic = "force-dynamic";

function isStudent(user) {
  return user?.roles?.some(
    (role) => String(role).toLowerCase() === "student"
  );
}

// GET: Load the logged-in student's profile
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

    const student = await prisma.user.findUnique({
      where: {
        id: BigInt(user.id),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Student profile not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      profile: {
        id: student.id.toString(),
        fullName: student.fullName,
        email: student.email,
        phone: student.phone || "",
        status: student.status,
        createdAt: student.createdAt,
        updatedAt: student.updatedAt,
        profileImage: null,
      },
    });
  } catch (error) {
    console.error("Student profile GET error:", error);

    return NextResponse.json(
      { error: "Unable to load your profile." },
      { status: 500 }
    );
  }
}

// PATCH: Update permitted student profile information
export async function PATCH(request) {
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

    const body = await request.json();

    const fullName =
      typeof body.fullName === "string"
        ? body.fullName.trim()
        : "";

    const phone =
      typeof body.phone === "string"
        ? body.phone.trim()
        : "";

    if (fullName.length < 2 || fullName.length > 150) {
      return NextResponse.json(
        { error: "Name must contain between 2 and 150 characters." },
        { status: 400 }
      );
    }

    if (phone.length > 30) {
      return NextResponse.json(
        { error: "Phone number cannot exceed 30 characters." },
        { status: 400 }
      );
    }

    const updatedStudent = await prisma.user.update({
      where: {
        id: BigInt(user.id),
      },
      data: {
        fullName,
        phone: phone || null,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: "Profile updated successfully.",
      profile: {
        id: updatedStudent.id.toString(),
        fullName: updatedStudent.fullName,
        email: updatedStudent.email,
        phone: updatedStudent.phone || "",
        status: updatedStudent.status,
        createdAt: updatedStudent.createdAt,
        updatedAt: updatedStudent.updatedAt,
        profileImage: null,
      },
    });
  } catch (error) {
    console.error("Student profile PATCH error:", error);

    return NextResponse.json(
      { error: "Unable to update your profile." },
      { status: 500 }
    );
  }
}
