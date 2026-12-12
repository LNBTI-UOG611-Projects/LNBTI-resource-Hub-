import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma.js";
import { getAuthenticatedUser } from "../../../../lib/auth/session.js";

export const dynamic = "force-dynamic";

function isLecturer(user) {
  return user?.roles?.some(
    (role) => String(role).toLowerCase() === "lecturer"
  );
}

// GET: Load the logged-in Lecturer's profile
export async function GET() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 }
      );
    }

    if (!isLecturer(user)) {
      return NextResponse.json(
        { error: "Lecturer access required." },
        { status: 403 }
      );
    }

    const lecturer = await prisma.user.findUnique({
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

    if (!lecturer) {
      return NextResponse.json(
        { error: "Lecturer profile not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      profile: {
        id: lecturer.id.toString(),
        fullName: lecturer.fullName,
        email: lecturer.email,
        phone: lecturer.phone || "",
        status: lecturer.status,
        createdAt: lecturer.createdAt,
        updatedAt: lecturer.updatedAt,
        profileImage: null,
      },
    });
  } catch (error) {
    console.error("Lecturer profile GET error:", error);

    return NextResponse.json(
      { error: "Unable to load your profile." },
      { status: 500 }
    );
  }
}

// PATCH: Update permitted Lecturer profile information
export async function PATCH(request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 }
      );
    }

    if (!isLecturer(user)) {
      return NextResponse.json(
        { error: "Lecturer access required." },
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

    const updatedLecturer = await prisma.user.update({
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
        id: updatedLecturer.id.toString(),
        fullName: updatedLecturer.fullName,
        email: updatedLecturer.email,
        phone: updatedLecturer.phone || "",
        status: updatedLecturer.status,
        createdAt: updatedLecturer.createdAt,
        updatedAt: updatedLecturer.updatedAt,
        profileImage: null,
      },
    });
  } catch (error) {
    console.error("Lecturer profile PATCH error:", error);

    return NextResponse.json(
      { error: "Unable to update your profile." },
      { status: 500 }
    );
  }
}
