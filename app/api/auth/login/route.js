
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { sameOriginFailure } from "../../../../lib/auth/authorization.js";
import { createSession } from "../../../../lib/auth/session.js";
import {
  FACILITY_OFFICER_ROLE_NAME,
  getRoleNames,
  SYSTEM_MANAGER_ROLE_NAME,
} from "../../../../lib/auth/roles.js";
import { prisma } from "../../../../lib/prisma.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_REQUEST_BODY_BYTES = 16 * 1024;

class RequestBodyTooLargeError extends Error {}

async function readJsonBody(request) {
  const reader = request.body?.getReader();

  if (!reader) {
    throw new SyntaxError("Request body is empty.");
  }

  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_REQUEST_BODY_BYTES) {
        try {
          await reader.cancel();
        } catch {}

        throw new RequestBodyTooLargeError();
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(body)
  );
}

export async function POST(request) {
  const originError = sameOriginFailure(request);

  if (originError) return originError;

  // Read and validate request body
  let payload;

  try {
    payload = await readJsonBody(request);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 413 }
      );
    }

    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 400 }
    );
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 400 }
    );
  }

  const email =
    typeof payload.email === "string"
      ? payload.email.trim().toLowerCase()
      : "";

  const password =
    typeof payload.password === "string"
      ? payload.password
      : "";

  if (
    !emailPattern.test(email) ||
    email.length > 255 ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 400 }
    );
  }

  try {
    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: "insensitive",
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        passwordHash: true,
        status: true,
        userRoles: {
          select: {
            role: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (
      !user ||
      user.status !== "ACTIVE" ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Get assigned user roles
    const roles = getRoleNames(user.userRoles);

    const normalizedRoles = roles.map((role) =>
      String(role).toUpperCase()
    );

    // Redirect according to user role
    let redirectTo = "/dashboard";

    if (
      normalizedRoles.includes(
        String(SYSTEM_MANAGER_ROLE_NAME).toUpperCase()
      )
    ) {
      redirectTo = "/dashboard";
    } else if (
      normalizedRoles.includes(
        String(FACILITY_OFFICER_ROLE_NAME).toUpperCase()
      )
    ) {
      redirectTo = "/facility-dashboard";
    } else if (normalizedRoles.includes("HOD")) {
      redirectTo = "/hod/dashboard";
    } else if (normalizedRoles.includes("REGISTRAR")) {
      redirectTo = "/registrar/dashboard";
    } else if (normalizedRoles.includes("STUDENT")) {
      redirectTo = "/student";
    }

    // Create authenticated session
    await createSession(user.id);

    return NextResponse.json({
      user: {
        fullName: user.fullName,
        email: user.email,
        roles,
      },
      redirectTo,
    });
  } catch (error) {
    console.error("Sign-in request failed.", {
      code: error?.code ?? "UNKNOWN",
    });

    return NextResponse.json(
      { error: "Sign in is temporarily unavailable." },
      { status: 500 }
    );
  }
}
