import { NextResponse } from "next/server";
import { sameOriginFailure } from "../auth/authorization.js";
import { REGISTRAR_ROLE_NAME } from "../auth/roles.js";
import { getAuthenticatedUser } from "../auth/session.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Wraps every Registrar route: same-origin check, login, role and error handling. */
export const registrarRoute = (handler) => roleRoute([REGISTRAR_ROLE_NAME], handler);

/** Same checks for any route: signed in, and holding one of the allowed roles. */
export function roleRoute(allowedRoles, handler) {
  return async (request, context) => {
    if (request.method !== "GET") {
      const originError = sameOriginFailure(request);
      if (originError) return originError;
    }

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new HttpError(401, "Authentication required.");
      if (!allowedRoles.some((role) => user.roles.includes(role))) {
        throw new HttpError(403, `${allowedRoles.join(" or ")} access required.`);
      }

      const params = (await context?.params) ?? {};
      return NextResponse.json(await handler({ request, params, userId: BigInt(user.id) }));
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error("Registrar request failed.", { code: error?.code ?? "UNKNOWN", message: error?.message });
      return NextResponse.json({ error: "This is temporarily unavailable." }, { status: 500 });
    }
  };
}

export function parseId(value) {
  const text = String(value);
  if (!/^[1-9]\d{0,17}$/.test(text)) throw new HttpError(400, "Invalid id.");
  return BigInt(text);
}

export async function readDecision(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") throw new HttpError(400, "Invalid request.");
  return {
    ...body,
    note: typeof body.note === "string" ? body.note.trim().slice(0, 500) : "",
  };
}
