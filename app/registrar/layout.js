import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../lib/auth/session.js";
import {
  REGISTRAR_ROLE_NAME,
  SYSTEM_MANAGER_ROLE_NAME,
} from "../../lib/auth/roles.js";
import LogoutButton from "../dashboard/logout-button.js";
import RegistrarNav from "./_components/nav.js";
import styles from "./registrar.module.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Registrar | LNBTI CampusFlow",
  description: "Registrar workspace for LNBTI CampusFlow.",
};

export default async function RegistrarLayout({ children }) {
  const user = await getAuthenticatedUser();

  if (!user) redirect("/");

  if (!user.roles.includes(REGISTRAR_ROLE_NAME)) {
    redirect(
      user.roles.includes(SYSTEM_MANAGER_ROLE_NAME)
        ? "/admin"
        : "/dashboard",
    );
  }

  return (
    <div className={styles.portal}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/registrar/dashboard">
          <span className={styles.brandMark} aria-hidden="true">LNBTI</span>
          <span>
            <strong>LNBTI CampusFlow</strong>
            <small>REGISTRAR WORKSPACE</small>
          </span>
        </Link>

        <p className={styles.connected}>
          <span className={styles.connectedDot} /> Campus operations, connected
        </p>

        <RegistrarNav />

        <div className={styles.waveOne} aria-hidden="true" />
        <div className={styles.waveTwo} aria-hidden="true" />

        <div className={styles.sidebarFooter}>
          <span>{user.fullName}</span>
          <LogoutButton />
          <small>Resource Allocation System</small>
        </div>
      </aside>

      <main className={styles.content}>{children}</main>
    </div>
  );
}


