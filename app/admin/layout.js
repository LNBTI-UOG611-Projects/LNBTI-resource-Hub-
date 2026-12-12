
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../lib/auth/session.js";
import { SYSTEM_MANAGER_ROLE_NAME } from "../../lib/auth/roles.js";

import Sidebar from "./components/sidebar.js";
import AdminHeader from "./components/admin-header.js";

import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  // 1. Get authenticated user
  const user = await getAuthenticatedUser();

  // 2. Check authentication
  if (!user) redirect("/");

  // 3. Check System Manager authorization
  if (!user.roles.includes(SYSTEM_MANAGER_ROLE_NAME)) {
    redirect("/dashboard");
  }

  // 4. Render admin interface
  return (
    <div className={styles.adminLayout}>
      <Sidebar user={user} />

      <div className={styles.mainArea}>
        <AdminHeader user={user} />

        <main className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  );
}
