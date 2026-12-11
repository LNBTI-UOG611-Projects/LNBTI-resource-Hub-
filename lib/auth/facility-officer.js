import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "./session.js";
import { FACILITY_OFFICER_ROLE_NAME, SYSTEM_MANAGER_ROLE_NAME } from "./roles.js";

export async function requireFacilityOfficer() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  if (
    !user.roles.includes(FACILITY_OFFICER_ROLE_NAME) ||
    user.roles.includes(SYSTEM_MANAGER_ROLE_NAME)
  ) {
    return {
      user: null,
      response: NextResponse.json({ error: "Facility Officer access required." }, { status: 403 }),
    };
  }

  return { user, response: null };
}
