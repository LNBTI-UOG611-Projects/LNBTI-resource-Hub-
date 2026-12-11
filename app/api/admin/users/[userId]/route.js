
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma.js";
import {
  requireSystemManager,
  sameOriginFailure,
} from "../../../../../lib/auth/authorization.js";
import { SYSTEM_MANAGER_ROLE_NAME } from "../../../../../lib/auth/roles.js";

const VALID_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];

function validateRoleIds(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const ids = [...new Set(value.map(String))];

  if (ids.some((id) => !/^[1-9]\d*$/.test(id))) {
    return null;
  }

  return ids.map((id) => BigInt(id));
}

export async function PATCH(request, { params }) {
  const originFailure = sameOriginFailure(request);
  if (originFailure) return originFailure;

  const { user, response } = await requireSystemManager();
  if (response) return response;

  try {
    const { userId } = await params;

    if (!/^[1-9]\d*$/.test(userId)) {
      return NextResponse.json(
        { error: "Invalid user ID." },
        { status: 400 }
      );
    }

    const targetId = BigInt(userId);
    const body = await request.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";
    const status = body.status;
    const roleIds = validateRoleIds(body.roleIds);

    if (!fullName || fullName.length > 150) {
      return NextResponse.json(
        { error: "Enter a valid full name (maximum 150 characters)." },
        { status: 400 }
      );
    }

    if (
      !email ||
      email.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (phone.length > 30) {
      return NextResponse.json(
        { error: "Phone number must not exceed 30 characters." },
        { status: 400 }
      );
    }

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Invalid account status." },
        { status: 400 }
      );
    }

    if (!roleIds) {
      return NextResponse.json(
        { error: "Assign at least one valid role." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: targetId },
      include: {
        userRoles: {
          include: { role: true },
        },
      },
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: "User not found." },
        { status: 404 }
      );
    }

    const existingRoles = await prisma.role.count({
      where: { id: { in: roleIds } },
    });

    if (existingRoles !== roleIds.length) {
      return NextResponse.json(
        { error: "One or more selected roles do not exist." },
        { status: 400 }
      );
    }

    const currentlySystemManager = existingUser.userRoles.some(
      ({ role }) => role.name === SYSTEM_MANAGER_ROLE_NAME
    );

    const willRemainSystemManager = await prisma.role.findFirst({
      where: {
        id: { in: roleIds },
        name: SYSTEM_MANAGER_ROLE_NAME,
      },
      select: { id: true },
    });

    const keepsSystemManagerRole = Boolean(willRemainSystemManager);

    // Prevent a System Manager from locking themselves out.
    if (
      existingUser.id.toString() === user.id &&
      (status !== "ACTIVE" || !keepsSystemManagerRole)
    ) {
      return NextResponse.json(
        {
          error:
            "You cannot deactivate yourself or remove your own System Manager role.",
        },
        { status: 400 }
      );
    }

    // Do not allow removal or deactivation of the last active System Manager.
    if (
      currentlySystemManager &&
      existingUser.status === "ACTIVE" &&
      (status !== "ACTIVE" || !keepsSystemManagerRole)
    ) {
      const activeManagerCount = await prisma.user.count({
        where: {
          status: "ACTIVE",
          userRoles: {
            some: {
              role: { name: SYSTEM_MANAGER_ROLE_NAME },
            },
          },
        },
      });

      if (activeManagerCount <= 1) {
        return NextResponse.json(
          {
            error:
              "You cannot remove or deactivate the last active System Manager.",
          },
          { status: 400 }
        );
      }
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: targetId },
        data: {
          fullName,
          email,
          phone: phone || null,
          status,
        },
      });

      await tx.userRole.deleteMany({
        where: { userId: targetId },
      });

      await tx.userRole.createMany({
        data: roleIds.map((roleId) => ({
          userId: targetId,
          roleId,
          assignedBy: BigInt(user.id),
        })),
      });

      return updated;
    });

    return NextResponse.json({
      message: "User updated successfully.",
      user: {
        id: updatedUser.id.toString(),
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        status: updatedUser.status,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "User not found." },
        { status: 404 }
      );
    }

    console.error("ADMIN_UPDATE_USER_ERROR:", error);

    return NextResponse.json(
      { error: "Unable to update user. Check the server logs." },
      { status: 500 }
    );
  }
}
