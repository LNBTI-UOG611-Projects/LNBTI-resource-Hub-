import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../lib/auth/session.js";

export default async function LecturerLayout({ children }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/");
  }

  const isLecturer = user.roles.some(
    (role) => role.toLowerCase() === "lecturer"
  );

  if (!isLecturer) {
    redirect("/");
  }

  return children;
}
