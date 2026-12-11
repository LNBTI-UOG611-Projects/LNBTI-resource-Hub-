import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../../lib/auth/session.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "Borrow equipment | LNBTI CampusFlow" };

export default async function EquipmentLayout({ children }) {
  if (!(await getAuthenticatedUser())) redirect("/");
  return children;
}
