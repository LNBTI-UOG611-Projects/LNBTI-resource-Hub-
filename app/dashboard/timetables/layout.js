import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../../lib/auth/session.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "Timetables | LNBTI CampusFlow" };

export default async function TimetablesLayout({ children }) {
  if (!(await getAuthenticatedUser())) redirect("/");
  return children;
}
