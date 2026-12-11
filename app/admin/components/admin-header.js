
import {
  ChevronDown,
} from "lucide-react";

import AdminNotifications from "./admin-notifications.js";
import styles from "../admin.module.css";

export default function AdminHeader({ user }) {
  const now = new Date();

  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Colombo",
    }).format(now)
  );

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";

  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Colombo",
  }).format(now);

  const initials = user.fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className={styles.topbar}>
      <div className={styles.headerWelcome}>
        <h2>
          {greeting}, {user.fullName}
        </h2>
        <p>{formattedDate}</p>
      </div>

      <div className={styles.headerActions}>
        <AdminNotifications />

        <div className={styles.profileMenu}>
          <div className={styles.profileAvatar}>
            {initials}
          </div>

          <div className={styles.profileInfo}>
            <strong>Admin</strong>
          </div>

          <ChevronDown size={14} />
        </div>
      </div>
    </header>
  );
}
