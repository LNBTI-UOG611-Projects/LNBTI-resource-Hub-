import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../lib/auth/session.js";
import LogoutButton from "../dashboard/logout-button.js";
import styles from "../registrar/registrar.module.css";
import HodNav from "./_components/nav.js";

export const dynamic = "force-dynamic";
export const metadata = { title: "HOD | LNBTI CampusFlow" };

export default async function HodLayout({ children }) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/");
  if (!user.roles.includes("HOD")) redirect("/dashboard");

  return (
    <div className={styles.portal}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/hod/dashboard">
          <span className={styles.brandMark} aria-hidden="true">LNBTI</span>
          <span>
            <strong>LNBTI CampusFlow</strong>
            <small>HOD WORKSPACE</small>
          </span>
        </Link>
        <p className={styles.connected}>
          <span className={styles.connectedDot} /> Campus operations, connected
        </p>
        <HodNav />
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
