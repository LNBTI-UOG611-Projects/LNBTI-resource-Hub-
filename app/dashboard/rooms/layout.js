import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../../lib/auth/session.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "Request a room | LNBTI CampusFlow" };

export default async function RoomRequestLayout({ children }) {
  if (!(await getAuthenticatedUser())) redirect("/");
  return children;
}
