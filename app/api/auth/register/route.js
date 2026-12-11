
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { sameOriginFailure } from "../../../../lib/auth/authorization.js";

import {
  PRIVILEGED_REGISTRATION_ROLES,
  PUBLIC_REGISTRATION_ROLES,
  STUDENT_ROLE_NAME,
} from "../../../../lib/auth/roles.js";

import { prisma } from "../../../../lib/prisma.js";

// Validation patterns
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const phonePattern = /^\+?[\d\s().-]{7,30}$/;

const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{10,72}$/;
const MAX_REQUEST_BODY_BYTES = 16 * 1024;

class RequestBodyTooLargeError extends Error {}

async function readJsonBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError("Request body is empty.");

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

  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
}

export async function POST(request) {
  // 1. Check request origin
  const originError = sameOriginFailure(request);

  if (originError) {
    return originError;
  }

  // 3. Read request body
  let payload;

  try {
    payload = await readJsonBody(request);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return NextResponse.json(
        { error: "Registration request is too large." },
        { status: 413 }
      );
    }
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }

  // 4. Validate request body
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }

  // 5. Extract and sanitize input values
  const fullName =
    typeof payload.fullName === "string"
      ? payload.fullName.trim()
      : "";

  const email =
    typeof payload.email === "string"
      ? payload.email.trim().toLowerCase()
      : "";

  const phone =
    typeof payload.phone === "string"
      ? payload.phone.trim()
      : "";

  const password =
    typeof payload.password === "string"
      ? payload.password
      : "";

  const confirmPassword =
    typeof payload.confirmPassword === "string"
      ? payload.confirmPassword
      : "";

  const roleName =
    typeof payload.role === "string"
      ? payload.role
      : "";

  // 6. Validate full name
  if (!fullName || fullName.length > 150) {
    return NextResponse.json(
      { error: "Enter your full name." },
      { status: 400 }
    );
  }

  // 7. Validate email
  if (!emailPattern.test(email) || email.length > 255) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  // 8. Validate phone number
  if (!phonePattern.test(phone)) {
    return NextResponse.json(
      { error: "Enter a valid phone number." },
      { status: 400 }
    );
  }

  // 9. Validate password
  if (
    !passwordPattern.test(password) ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return NextResponse.json(
      {
        error:
          "Use 10-72 characters with uppercase, lowercase, a number, and a symbol.",
      },
      { status: 400 }
    );
  }

  // 10. Confirm password
  if (password !== confirmPassword) {
    return NextResponse.json(
      { error: "Passwords do not match." },
      { status: 400 }
    );
  }

  // 11. Check Terms and Conditions
  if (payload.termsAccepted !== true) {
    return NextResponse.json(
      {
        error: "Accept the Terms and Conditions to continue.",
      },
      { status: 400 }
    );
  }

  // 12. Validate registration role
  if (!PUBLIC_REGISTRATION_ROLES.includes(roleName)) {
    return NextResponse.json(
      { error: "Select an available registration role." },
      { status: 400 }
    );
  }

  try {
    // 13. Check whether email already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: "insensitive",
        },
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error: "An account with that email already exists.",
        },
        { status: 409 }
      );
    }

    // 14. Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // 15. Student registration
    if (roleName === STUDENT_ROLE_NAME) {
      await prisma.user.create({
        data: {
          fullName,
          email,
          phone,
          passwordHash,
          status: "ACTIVE",

          userRoles: {
            create: {
              role: {
                connect: {
                  name: STUDENT_ROLE_NAME,
                },
              },
            },
          },
        },
      });

      return NextResponse.json(
        {
          message:
            "Registration successful. You can now sign in.",
        },
        { status: 201 }
      );
    }

    // 16. Lecturer and other privileged registrations
    if (PRIVILEGED_REGISTRATION_ROLES.includes(roleName)) {
      await prisma.user.create({
        data: {
          fullName,
          email,
          phone,
          passwordHash,
          status: "INACTIVE",

          roleApprovalRequest: {
            create: {
              requestedRole: {
                connect: {
                  name: roleName,
                },
              },
            },
          },
        },
      });

      return NextResponse.json(
        {
          message:
            "Your registration has been submitted successfully. Your account is pending approval by the System Administrator.",
        },
        { status: 202 }
      );
    }

    // 17. Invalid role fallback
    return NextResponse.json(
      {
        error: "Select an available registration role.",
      },
      { status: 400 }
    );

  } catch (error) {
    // Duplicate email
    if (error?.code === "P2002") {
      return NextResponse.json(
        {
          error: "An account with that email already exists.",
        },
        { status: 409 }
      );
    }

    // Database record not found
    if (error?.code === "P2025") {
      return NextResponse.json(
        {
          error: "Registration is temporarily unavailable.",
        },
        { status: 503 }
      );
    }

    // Avoid logging Prisma messages or metadata that may contain submitted data.
    console.error("Registration request failed.", { code: error?.code ?? "UNKNOWN" });

    // Other unexpected errors
    return NextResponse.json(
      {
        error:
          "Registration could not be completed. Please try again.",
      },
      { status: 500 }
    );
  }
}
