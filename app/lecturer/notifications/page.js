
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import styles from "./notifications.module.css";

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    door: <><path d="M4 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16"/><path d="M2 21h20"/><circle cx="14" cy="12" r=".6" fill="currentColor"/></>,
    box: <><path d="m3 7 9 5 9-5"/><path d="M3 7v10l9 5 9-5V7l-9-5z"/><path d="M12 12v10"/></>,
    wrench: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z"/>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></>,
    menu: <><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></>,
    close: <><path d="m18 6-12 12"/><path d="m6 6 12 12"/></>,
    panelLeft: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    checkAll: <><path d="m2 12 4 4L16 6"/><path d="m9 12 4 4 9-10"/></>,
    arrowRight: <><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></>,
    calendar: <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".6" fill="currentColor"/></>,
  };

  return <svg {...common}>{paths[name] || null}</svg>;
}

const notificationTypeInfo = {
  INFO: { label: "Information", icon: "info", style: "system" },
  SUCCESS: { label: "Success", icon: "check", style: "resource" },
  WARNING: { label: "Warning", icon: "bell", style: "issue" },
  ERROR: { label: "Error", icon: "info", style: "room" },
};

const mainNavigation = [
  { label: "Dashboard", href: "/lecturer", icon: "grid" },
  { label: "Room Requests", href: "/lecturer/rooms", icon: "door" },
  { label: "Resource Borrowing", href: "/lecturer/resources", icon: "box" },
  { label: "Report Issues", href: "/lecturer/issues", icon: "wrench" },
];

const accountNavigation = [
  { label: "Notifications", href: "/lecturer/notifications", icon: "bell" },
  { label: "My Profile", href: "/lecturer/profile", icon: "user" },
];

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  hour: "numeric",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatNotification(notification) {
  const date = new Date(notification.createdAt);

  return {
    ...notification,
    read: notification.isRead,
    time: timeFormatter.format(date),
    date: dateFormatter.format(date),
    status: notification.isRead ? "Read" : "Unread",
    typeInfo:
      notificationTypeInfo[notification.type] ||
      notificationTypeInfo.INFO,
  };
}

export default function LecturerNotificationsPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  async function loadNotifications() {
    const response = await fetch("/api/lecturer/notifications", {
      credentials: "include",
      cache: "no-store",
    });

    if (response.status === 401) {
      window.location.href = "/";
      return;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || data.message || "Unable to load notifications.");
    }

    setNotifications(
      (data.notifications || []).map(formatNotification)
    );
  }

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (response.status === 401) {
          window.location.href = "/";
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load your account.");
        }

        const data = await response.json();
        const roles = data.user?.roles || [];

        const isLecturer = roles.some((role) =>
          (typeof role === "string" ? role : role.name)
            ?.toLowerCase()
            .includes("lecturer")
        );

        if (!isLecturer) {
          throw new Error("You do not have permission to access this page.");
        }

        if (!active) return;

        setUser(data.user);
        await loadNotifications();
      } catch (err) {
        if (active) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const readCount = notifications.length - unreadCount;

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter((item) => !item.read);
    }

    if (filter === "read") {
      return notifications.filter((item) => item.read);
    }

    return notifications;
  }, [notifications, filter]);

  async function markAsRead(id) {
    if (updatingId || markingAll) return;

    setUpdatingId(id);
    setActionError("");

    try {
      const response = await fetch("/api/lecturer/notifications", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || data.message || "Unable to update notification.");
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, read: true, status: "Read" }
            : item
        )
      );
    } catch (err) {
      setActionError(err.message || "Unable to update notification.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function markAllAsRead() {
    if (unreadCount === 0 || markingAll || updatingId) return;

    setMarkingAll(true);
    setActionError("");

    try {
      const response = await fetch("/api/lecturer/notifications", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || data.message || "Unable to update notifications.");
      }

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          read: true,
          status: "Read",
        }))
      );
    } catch (err) {
      setActionError(err.message || "Unable to update notifications.");
    } finally {
      setMarkingAll(false);
    }
  }

  function handleLogout() {
    fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    }).finally(() => {
      window.location.href = "/";
    });
  }

  const firstName = user?.fullName?.split(" ")[0] || "Lecturer";

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loader} />
        <p>Loading notifications...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorScreen}>
        <h2>Unable to open notifications</h2>
        <p>{error}</p>
        <button onClick={() => (window.location.href = "/")}>
          Return to Login
        </button>
      </div>
    );
  }

  return (
    <div className={`${styles.dashboard} ${sidebarCollapsed ? styles.dashboardCollapsed : ""}`}>
      {/* MOBILE HEADER */}
      <header className={styles.mobileHeader}>
        <div className={styles.mobileBrand}>
          <div className={styles.logo}>LN</div>
          <strong>CampusFlow</strong>
        </div>

        <button
          className={styles.menuToggle}
          onClick={() => setMobileMenu((value) => !value)}
          aria-label="Toggle navigation"
        >
          <Icon name={mobileMenu ? "close" : "menu"} size={22} />
        </button>
      </header>

      {/* SIDEBAR */}
      <aside
        className={`${styles.sidebar} ${
          sidebarCollapsed ? styles.sidebarCollapsed : ""
        } ${mobileMenu ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.sidebarTop}>
          <button
            className={styles.collapseToggle}
            onClick={() => setSidebarCollapsed((value) => !value)}
            aria-label="Toggle sidebar width"
            title="Collapse or expand sidebar"
          >
            <Icon name="panelLeft" size={18} />
          </button>
        </div>

        <div className={styles.brand}>
          <div className={styles.logo}>LN</div>
          <div className={styles.brandText}>
            <h2>CampusFlow</h2>
            <span>LNBTI PORTAL</span>
          </div>
        </div>

        <div className={styles.sidebarScroll}>
          <div className={styles.menuLabel}>MAIN MENU</div>

          <nav className={styles.navigation}>
            {mainNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles.navLink}
                title={sidebarCollapsed ? item.label : undefined}
                onClick={() => setMobileMenu(false)}
              >
                <span className={styles.navIcon}>
                  <Icon name={item.icon} size={18} />
                </span>
                <span className={styles.navText}>{item.label}</span>
              </Link>
            ))}

            <div className={styles.menuLabel}>ACCOUNT</div>

            {accountNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={
                  item.href === "/lecturer/notifications"
                    ? styles.activeLink
                    : styles.navLink
                }
                title={sidebarCollapsed ? item.label : undefined}
                onClick={() => setMobileMenu(false)}
              >
                <span className={styles.navIcon}>
                  <Icon name={item.icon} size={18} />
                </span>
                <span className={styles.navText}>{item.label}</span>

                {item.href === "/lecturer/notifications" && unreadCount > 0 && (
                  <span className={styles.sidebarBadge}>{unreadCount}</span>
                )}
              </Link>
            ))}
          </nav>
        </div>

        <div className={styles.sidebarBottom}>
          <div className={styles.helpCard}>
            <span className={styles.helpIcon}>
              <Icon name="info" size={18} />
            </span>
            <div className={styles.helpText}>
              <strong>Need assistance?</strong>
              <p>Contact campus support for help.</p>
            </div>
          </div>

          <button className={styles.logoutButton} onClick={handleLogout}>
            <Icon name="logout" size={17} />
            <span className={styles.navText}>Sign out</span>
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className={styles.mobileOverlay}
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}

      {/* MAIN CONTENT */}
      <main className={styles.mainContent}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.breadcrumb}>CampusFlow / Lecturer</span>
            <h1>Notifications</h1>
          </div>

          <div className={styles.topbarRight}>
            <div className={styles.profile}>
              <div className={styles.avatar}>
                {firstName.charAt(0).toUpperCase()}
              </div>
              <div className={styles.profileInfo}>
                <strong>{user?.fullName}</strong>
                <span>Lecturer</span>
              </div>
            </div>
          </div>
        </header>

        {/* PAGE INTRO */}
        <section className={styles.pageIntro}>
          <div>
            <span className={styles.eyebrow}>LECTURER WORKSPACE</span>
            <h2>Stay up to date</h2>
            <p>
              View important updates and messages from CampusFlow.
            </p>
          </div>

          <div className={styles.introIcon}>
            <Icon name="bell" size={34} />
            {unreadCount > 0 && <span className={styles.introDot} />}
          </div>
        </section>

        {/* SUMMARY */}
        <section className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.purple}`}>
              <Icon name="bell" size={22} />
            </div>
            <div>
              <span>Total Notifications</span>
              <h2>{notifications.length}</h2>
              <small>All notifications</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.orange}`}>
              <Icon name="info" size={22} />
            </div>
            <div>
              <span>Unread</span>
              <h2>{unreadCount}</h2>
              <small>Need your attention</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.green}`}>
              <Icon name="checkAll" size={22} />
            </div>
            <div>
              <span>Read</span>
              <h2>{readCount}</h2>
              <small>Already viewed</small>
            </div>
          </div>
        </section>

        {/* NOTIFICATIONS */}
        <section className={styles.notificationSection}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.eyebrow}>YOUR UPDATES</span>
              <h2>Recent Notifications</h2>
              <p>Keep track of important updates from CampusFlow.</p>
            </div>

            <button
              className={styles.markAllButton}
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || markingAll || !!updatingId}
            >
              <Icon name="checkAll" size={16} />
              {markingAll ? "Updating..." : "Mark all as read"}
            </button>
          </div>

          {actionError && (
            <div className={styles.errorScreen} role="alert">
              <p>{actionError}</p>
            </div>
          )}

          <div className={styles.filterBar}>
            <div className={styles.filterTabs}>
              {[
                { value: "all", label: "All", count: notifications.length },
                { value: "unread", label: "Unread", count: unreadCount },
                { value: "read", label: "Read", count: readCount },
              ].map((tab) => (
                <button
                  key={tab.value}
                  className={filter === tab.value ? styles.selectedFilter : ""}
                  onClick={() => setFilter(tab.value)}
                >
                  {tab.label}
                  <span>{tab.count}</span>
                </button>
              ))}
            </div>

            <span className={styles.notificationCount}>
              {filteredNotifications.length} notification(s)
            </span>
          </div>

          <div className={styles.notificationList}>
            {filteredNotifications.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <Icon name="bell" size={30} />
                </div>
                <h3>No notifications here</h3>
                <p>
                  {filter === "unread"
                    ? "You have no unread notifications."
                    : filter === "read"
                    ? "You have not read any notifications yet."
                    : "You don't have any notifications yet."}
                </p>

                {filter !== "all" && (
                  <button onClick={() => setFilter("all")}>
                    View all notifications
                  </button>
                )}
              </div>
            ) : (
              filteredNotifications.map((notification) => {
                const typeInfo = notification.typeInfo;

                return (
                  <article
                    key={notification.id}
                    className={`${styles.notificationCard} ${
                      !notification.read ? styles.unreadCard : ""
                    }`}
                  >
                    <div
                      className={`${styles.notificationIcon} ${
                        styles[typeInfo.style] || styles.system
                      }`}
                    >
                      <Icon name={typeInfo.icon} size={21} />
                    </div>

                    <div className={styles.notificationContent}>
                      <div className={styles.notificationHeading}>
                        <div className={styles.titleGroup}>
                          {!notification.read && (
                            <span className={styles.unreadDot} />
                          )}
                          <h3>{notification.title}</h3>
                        </div>

                        <span className={styles.notificationTime}>
                          <Icon name="clock" size={13} />
                          {notification.time}
                        </span>
                      </div>

                      <p>{notification.message}</p>

                      <div className={styles.notificationMeta}>
                        <span className={styles.categoryTag}>
                          {typeInfo.label}
                        </span>

                        <span className={styles.statusTag}>
                          {notification.status}
                        </span>

                        <span className={styles.dateLabel}>
                          {notification.date}
                        </span>
                      </div>

                      <div className={styles.notificationActions}>
                        {!notification.read && (
                          <button
                            className={styles.markReadButton}
                            onClick={() => markAsRead(notification.id)}
                            disabled={updatingId === notification.id || markingAll}
                          >
                            <Icon name="check" size={14} />
                            {updatingId === notification.id
                              ? "Updating..."
                              : "Mark as read"}
                          </button>
                        )}

                        {notification.read && (
                          <span className={styles.viewLink}>
                            <Icon name="check" size={14} />
                            Read
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <footer className={styles.footer}>
          © 2026 LNBTI CampusFlow. All rights reserved.
        </footer>
      </main>
    </div>
  );
}
