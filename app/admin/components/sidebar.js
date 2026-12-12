
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ChartNoAxesColumn,
  Users,
  ShieldCheck,
  Settings,
  PanelLeft,
  Menu,
  X,
} from "lucide-react";

import styles from "./sidebar.module.css";
import LogoutButton from "../../dashboard/logout-button.js";

const navigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Reports", href: "/admin/reports", icon: ChartNoAxesColumn },
  { label: "User Management", href: "/admin/users", icon: Users },
  { label: "Account Approvals", href: "/admin/approvals", icon: ShieldCheck },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default function Sidebar({ user }) {
  const pathname = usePathname();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <>
      {/* Mobile header */}
      <header className={styles.mobileHeader}>
        <Link href="/admin" className={styles.mobileBrand}>
          <div className={styles.logo}>LN</div>
          <strong>CampusFlow</strong>
        </Link>

        <button
          className={styles.menuToggle}
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Toggle navigation"
          aria-expanded={mobileMenu}
        >
          {mobileMenu ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${styles.sidebar} ${
          sidebarCollapsed ? styles.sidebarCollapsed : ""
        } ${mobileMenu ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.sidebarTop}>
          <button
            className={styles.collapseToggle}
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <PanelLeft size={18} />
          </button>
        </div>

        {/* Brand */}
        <Link href="/admin" className={styles.brand}>
          <div className={styles.logo}>LN</div>

          <div className={styles.brandText}>
            <h2>CampusFlow</h2>
            <span>LNBTI ADMIN PORTAL</span>
          </div>
        </Link>

        {/* Navigation */}
        <div className={styles.sidebarScroll}>
          <div className={styles.sidebarStatus}>
            <span className={styles.statusDot} />
            <span>Administration, connected</span>
          </div>

          <div className={styles.menuLabel}>MAIN MENU</div>

          <nav className={styles.navigation} aria-label="Admin navigation">
            {navigation.map((item) => {
              const Icon = item.icon;

              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    isActive ? styles.activeLink : styles.navLink
                  }
                  aria-current={isActive ? "page" : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                  onClick={() => setMobileMenu(false)}
                >
                  <div className={styles.navIconWrapper}>
                    <Icon size={18} />
                  </div>

                  <span className={styles.navText}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Coral footer */}
        <div className={styles.sidebarBottom}>
          <div className={styles.userInfoBottom}>
            <span className={styles.userName}>
              {user?.fullName || "System Manager"}
            </span>

            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileMenu && (
        <button
          className={styles.mobileOverlay}
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}
    </>
  );
}
