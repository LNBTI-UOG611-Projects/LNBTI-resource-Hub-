
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../lib/auth/session.js";

export default async function StudentLayout({ children }) {
  const user = await getAuthenticatedUser();

  // User must be logged in
  if (!user) {
    redirect("/");
  }

  // User must have Student role
  const isStudent = user.roles.some(
    (role) => role.toLowerCase() === "student"
  );

  if (!isStudent) {
    redirect("/");
  }

  return children;
}
