
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Package,
  ClipboardList,
  ChartNoAxesColumn,
  Users,
  Settings,
  Building2,
  ShieldCheck,
} from "lucide-react";

import styles from "./sidebar.module.css";
import LogoutButton from "../../dashboard/logout-button.js";

const navigation = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  
  {
    label: "Reports",
    href: "/admin/reports",
    icon: ChartNoAxesColumn,
  },
  {
    label: "User Management",
    href: "/admin/users",
    icon: Users,
  },
  {
    label: "Account Approvals",
    href: "/admin/approvals",
    icon: ShieldCheck,
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <Link href="/admin" className={styles.brand}>
        <div className={styles.brandIcon}>
          <Building2 size={19} strokeWidth={1.7} />
        </div>

        <span className={styles.brandName}>
          Campus<span>Flow</span>
        </span>
      </Link>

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
              className={`${styles.navLink} ${
                isActive ? styles.activeLink : ""
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={16} strokeWidth={1.7} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className={styles.sidebarFooter}>
        <LogoutButton />
      </div>
    </aside>
  );
}
