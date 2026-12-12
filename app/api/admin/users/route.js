
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma.js";
import {
  requireSystemManager,
  sameOriginFailure,
} from "../../../../lib/auth/authorization.js";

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

export async function POST(request) {
  const originFailure = sameOriginFailure(request);
  if (originFailure) return originFailure;

  const { user, response } = await requireSystemManager();
  if (response) return response;

  try {
    const body = await request.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";
    const password =
      typeof body.password === "string" ? body.password : "";
    const status = body.status || "ACTIVE";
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

    if (
      password.length < 10 ||
      password.length > 128 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      return NextResponse.json(
        {
          error:
            "Password must be 10–128 characters and include uppercase, lowercase, number and special character.",
        },
        { status: 400 }
      );
    }

    if (!roleIds) {
      return NextResponse.json(
        { error: "Assign at least one valid role." },
        { status: 400 }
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

    const passwordHash = await bcrypt.hash(password, 12);

    const createdUser = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          fullName,
          email,
          phone: phone || null,
          passwordHash,
          status,
        },
      });

      await tx.userRole.createMany({
        data: roleIds.map((roleId) => ({
          userId: newUser.id,
          roleId,
          assignedBy: BigInt(user.id),
        })),
      });

      return newUser;
    });

    return NextResponse.json(
      {
        message: "User created successfully.",
        user: {
          id: createdUser.id.toString(),
          fullName: createdUser.fullName,
          email: createdUser.email,
          status: createdUser.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    console.error("ADMIN_CREATE_USER_ERROR:", error);

    return NextResponse.json(
      { error: "Unable to create user. Check the server logs." },
      { status: 500 }
    );
  }
}

