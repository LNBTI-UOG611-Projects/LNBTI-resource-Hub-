"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import styles from "./lecturer.module.css";

// ==========================================
// INLINE SVG ICONS
// ==========================================
function Icon({ name, size = 20, strokeWidth = 1.8, className = "" }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": "true",
  };

  const paths = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    door: (
      <>
        <path d="M4 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16" />
        <path d="M2 21h20" />
        <circle cx="14" cy="12" r="0.6" fill="currentColor" />
      </>
    ),
    box: (
      <>
        <path d="M21 8v9a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 17V8" />
        <path d="M3.3 7 12 12l8.7-5" />
        <path d="M12 22V12" />
        <path d="m7.5 4.3 9 5.2" />
      </>
    ),
    wrench: (
      <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z" />
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.7 21a2 2 0 0 1-3.4 0" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="M16 17l5-5-5-5" />
        <path d="M21 12H9" />
      </>
    ),
    lifebuoy: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
        <path d="m5.6 5.6 3.5 3.5" />
        <path d="m14.9 14.9 3.5 3.5" />
        <path d="m5.6 18.4 3.5-3.5" />
        <path d="m14.9 9.1 3.5-3.5" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    ),
    close: (
      <>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </>
    ),
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
    arrowRight: (
      <>
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4" />
        <path d="M8 2v4" />
        <path d="M3 10h18" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    building: (
      <>
        <path d="M6 21V4a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v17" />
        <path d="M15 9h3a1 1 0 0 1 1 1v11" />
        <path d="M3 21h18" />
        <path d="M9 7h1" />
        <path d="M9 11h1" />
        <path d="M9 15h1" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5" />
        <circle cx="12" cy="8" r="0.6" fill="currentColor" />
      </>
    ),
    graduation: (
      <>
        <path d="M22 10 12 5 2 10l10 5 10-5z" />
        <path d="M6 12v5c0 1 2.7 3 6 3s6-2 6-3v-5" />
        <path d="M22 10v6" />
      </>
    ),
    panelLeft: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M9 3v18" />
      </>
    ),
  };

  return <svg {...props}>{paths[name] || null}</svg>;
}

// ==========================================
// DATA & HELPERS
// ==========================================
const quickActions = [
  {
    icon: "door",
    title: "Request a Room",
    description: "Find and request a suitable campus room.",
    link: "/lecturer/rooms",
    color: "purple",
  },
  {
    icon: "box",
    title: "Borrow Resources",
    description: "Request equipment and learning resources.",
    link: "/lecturer/resources",
    color: "coral",
  },
  {
    icon: "wrench",
    title: "Report an Issue",
    description: "Report a campus maintenance problem.",
    link: "/lecturer/issues",
    color: "blue",
  },
];

const navItems = [
  { icon: "grid", label: "Dashboard", href: "/lecturer", active: true },
  { icon: "door", label: "Room Requests", href: "/lecturer/rooms" },
  { icon: "box", label: "Resource Borrowing", href: "/lecturer/resources" },
  { icon: "wrench", label: "Report Issues", href: "/lecturer/issues" },
];

const accountItems = [
  { icon: "bell", label: "Notifications", href: "/lecturer/notifications" },
  { icon: "user", label: "My Profile", href: "/lecturer/profile" },
];

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function getMonday(date) {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  result.setHours(0, 0, 0, 0);
  return result;
}

function formatDate(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getRoomStatus(room, allocations, date) {
  const dateStr = dateKey(date);

  if (room.status === "MAINTENANCE" || room.status === "UNAVAILABLE") {
    return { status: "maintenance", label: "Under Maintenance" };
  }

  const dayAllocations = allocations.filter(
    (a) => a.roomId === room.id && a.allocationDate === dateStr
  );

  if (dayAllocations.length > 0) {
    const alloc = dayAllocations[0];
    return {
      status: "allocated",
      label: "Allocated",
      time: `${alloc.startTime} - ${alloc.endTime}`,
      allocationId: alloc.id,
    };
  }

  return { status: "available", label: "Available" };
}

// ==========================================
// NEW: GET AVAILABLE ROOMS FOR A DATE
// ==========================================
function getAvailableRoomsForDate(rooms, allocations, date) {
  const dateStr = dateKey(date);

  return rooms.filter((room) => {
    if (room.status !== "AVAILABLE") return false;

    const hasAllocation = allocations.some(
      (allocation) =>
        allocation.roomId === room.id &&
        allocation.allocationDate === dateStr
    );

    return !hasAllocation;
  });
}

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function LecturerDashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [view, setView] = useState("week");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Room data
  const [rooms, setRooms] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [roomDataLoading, setRoomDataLoading] = useState(true);
  const [roomDataError, setRoomDataError] = useState("");

  // NEW: Request popup states
  const [requestPopup, setRequestPopup] = useState(null);
  const [popupRoomId, setPopupRoomId] = useState("");

  // ==========================================
  // NEW: REQUEST POPUP FUNCTIONS
  // ==========================================
  function openRequestTypePopup(date, room = null) {
    const availableRooms = getAvailableRoomsForDate(
      rooms,
      allocations,
      date
    );

    if (availableRooms.length === 0) return;

    setRequestPopup({
      date: dateKey(date),
      rooms: availableRooms,
    });

    setPopupRoomId(room?.id || availableRooms[0].id);
    setSelectedEvent(null);
  }

  function closeRequestTypePopup() {
    setRequestPopup(null);
    setPopupRoomId("");
  }

  function continueToRoomRequest(requestType) {
    if (!requestPopup || !popupRoomId) return;

    const selectedRoom = requestPopup.rooms.find(
      (room) => room.id === popupRoomId
    );

    if (!selectedRoom) return;

    const params = new URLSearchParams({
      type: requestType,
      roomId: selectedRoom.id,
      date: requestPopup.date,
    });

    window.location.href = `/lecturer/rooms?${params.toString()}`;
  }

  // Close popup with Escape key
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setRequestPopup(null);
        setPopupRoomId("");
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // ==========================================
  // LOAD USER
  // ==========================================
  useEffect(() => {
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

        if (!response.ok) throw new Error("Unable to load your account.");

        const data = await response.json();
        const roles = data.user?.roles || [];

        const isLecturer = roles.some((role) =>
          (typeof role === "string" ? role : role.name)
            ?.toLowerCase()
            .includes("lecturer")
        );

        if (!isLecturer) {
          setError("You do not have permission to access this dashboard.");
          return;
        }

        setUser(data.user);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  // ==========================================
  // FETCH ROOM DATA
  // ==========================================
  useEffect(() => {
    async function fetchRoomData() {
      setRoomDataLoading(true);
      setRoomDataError("");

      let start, end;

      if (view === "week") {
        const monday = getMonday(currentDate);
        start = dateKey(monday);
        end = dateKey(addDays(monday, 6));
      } else {
        const first = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth(),
          1
        );
        const startOfMonth = getMonday(first);
        start = dateKey(startOfMonth);
        end = dateKey(addDays(startOfMonth, 41));
      }

      try {
        const response = await fetch(
          `/api/lecturer/room-status?startDate=${start}&endDate=${end}`,
          { credentials: "include" }
        );

        if (!response.ok) throw new Error("Failed to load room data");

        const data = await response.json();

        setRooms(data.rooms || []);
        setAllocations(data.allocations || []);
      } catch (err) {
        setRoomDataError(err.message || "Could not load room status.");
      } finally {
        setRoomDataLoading(false);
      }
    }

    if (!loading) {
      fetchRoomData();
    }
  }, [currentDate, view, loading]);

  const firstName = user?.fullName?.split(" ")[0] || "Lecturer";

  const weekDates = useMemo(() => {
    const monday = getMonday(currentDate);
    return Array.from({ length: 7 }, (_, index) =>
      addDays(monday, index)
    );
  }, [currentDate]);

  const monthDates = useMemo(() => {
    const first = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );
    const start = getMonday(first);

    return Array.from({ length: 42 }, (_, index) =>
      addDays(start, index)
    );
  }, [currentDate]);

  function changePeriod(amount) {
    if (view === "week") {
      setCurrentDate((date) => addDays(date, amount * 7));
    } else {
      setCurrentDate(
        (date) =>
          new Date(date.getFullYear(), date.getMonth() + amount, 1)
      );
    }

    setSelectedEvent(null);
    closeRequestTypePopup();
  }

  function goToday() {
    setCurrentDate(new Date());
    setSelectedEvent(null);
    closeRequestTypePopup();
  }

  function getEvents(date) {
    const dateStr = dateKey(date);

    const dayAllocations = allocations.filter(
      (a) => a.allocationDate === dateStr
    );

    const allocationEvents = dayAllocations.map((a) => ({
      id: `alloc-${a.id}`,
      type: "allocation",
      title: `Room ${a.room.name || a.room.code}`,
      subtitle: "Room Allocation",
      room: a.room.name || a.room.code,
      building: a.room.building?.name || "",
      start: a.startTime,
      end: a.endTime,
      date: a.allocationDate,
      status: "allocated",
    }));

    return allocationEvents;
  }

  function periodTitle() {
    if (view === "month") {
      return currentDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
    }

    const first = weekDates[0];
    const last = weekDates[6];

    if (first.getMonth() === last.getMonth()) {
      return first.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
    }

    return `${first.toLocaleDateString("en-US", {
      month: "short",
    })} - ${last.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    })}`;
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.href = "/";
    }
  }

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loader}></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorScreen}>
        <h2>Unable to open dashboard</h2>
        <p>{error}</p>
        <button onClick={() => (window.location.href = "/")}>
          Return to Login
        </button>
      </div>
    );
  }

  return (
    <div
      className={`${styles.dashboard} ${
        sidebarCollapsed ? styles.dashboardCollapsed : ""
      }`}
    >
      {/* MOBILE HEADER */}
      <header className={styles.mobileHeader}>
        <div className={styles.brand}>
          <div className={styles.logo}>LN</div>
          <strong>CampusFlow</strong>
        </div>

        <button
          className={styles.menuToggle}
          onClick={() => setMobileMenu(!mobileMenu)}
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
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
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
          {/* NEW: Connection Status Pill */}
          <div className={styles.sidebarStatus}>
            <span className={styles.statusDot} />
            <span>Campus operations, connected</span>
          </div>

          <div className={styles.menuLabel}>MAIN MENU</div>

          <nav className={styles.navigation}>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={item.active ? styles.activeLink : styles.navLink}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <div className={styles.navIconWrapper}>
                  <Icon name={item.icon} size={18} />
                </div>

                <span className={styles.navText}>{item.label}</span>
              </Link>
            ))}

            <div
              className={styles.menuLabel}
              style={{ marginTop: "24px" }}
            >
              ACCOUNT
            </div>

            {accountItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles.navLink}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <div className={styles.navIconWrapper}>
                  <Icon name={item.icon} size={18} />
                </div>

                <span className={styles.navText}>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* NEW: Curved Coral Bottom Section */}
        <div className={styles.sidebarBottom}>
          <div className={styles.userInfoBottom}>
            <span className={styles.userName}>
              {user?.fullName || "Lecturer Name"}
            </span>
            <button
              className={styles.logoutButton}
              onClick={handleLogout}
              title={sidebarCollapsed ? "Sign out" : undefined}
            >
              <Icon name="logout" size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className={styles.mobileOverlay}
          onClick={() => setMobileMenu(false)}
          aria-label="Close menu"
        />
      )}

      {/* MAIN */}
      <main className={styles.mainContent}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.breadcrumb}>
              CampusFlow / Lecturer
            </span>
            <h2>Dashboard</h2>
          </div>

          <div className={styles.topbarRight}>
            <Link
              href="/lecturer/notifications"
              className={styles.notificationButton}
              aria-label="Notifications"
            >
              <Icon name="bell" size={19} />
            </Link>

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

        {/* WELCOME */}
        <section className={styles.welcomeSection}>
          <div>
            <span className={styles.welcomeLabel}>
              LECTURER WORKSPACE
            </span>

            <h1>Good morning, {firstName}!</h1>

            <p>
              Welcome to your campus workspace. Manage your room allocations,
              lectures and campus services here.
            </p>
          </div>

          <div className={styles.welcomeIcon}>
            <Icon name="graduation" size={36} />
          </div>
        </section>

        {/* STATISTICS */}
        <section className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.purple}`}>
              <Icon name="door" size={22} />
            </div>

            <div>
              <span>Room Requests</span>
              <h2>02</h2>
              <small>Demo statistics</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.coral}`}>
              <Icon name="box" size={22} />
            </div>

            <div>
              <span>Resource Requests</span>
              <h2>01</h2>
              <small>Demo statistics</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.blue}`}>
              <Icon name="wrench" size={22} />
            </div>

            <div>
              <span>Reported Issues</span>
              <h2>01</h2>
              <small>Demo statistics</small>
            </div>
          </div>
        </section>

        {/* CALENDAR */}
        <section className={styles.calendarSection}>
          <div className={styles.calendarHeading}>
            <div>
              <span className={styles.sectionEyebrow}>
                YOUR SCHEDULE
              </span>

              <h2>Campus Calendar</h2>
              <p>View room availability and your allocations.</p>
            </div>

            <div className={styles.calendarActions}>
              <button className={styles.todayButton} onClick={goToday}>
                Today
              </button>

              <div className={styles.viewToggle}>
                <button
                  className={view === "week" ? styles.selectedView : ""}
                  onClick={() => {
                    setView("week");
                    setSelectedEvent(null);
                    closeRequestTypePopup();
                  }}
                >
                  Week
                </button>

                <button
                  className={view === "month" ? styles.selectedView : ""}
                  onClick={() => {
                    setView("month");
                    setSelectedEvent(null);
                    closeRequestTypePopup();
                  }}
                >
                  Month
                </button>
              </div>
            </div>
          </div>

          <div className={styles.calendarToolbar}>
            <div className={styles.calendarTitleGroup}>
              <h3>{periodTitle()}</h3>

              <div className={styles.calendarLegend}>
                <span>
                  <i className={styles.allocationDot}></i> Allocated
                </span>

                <span>
                  <i className={styles.availableDot}></i> Available
                </span>

                <span>
                  <i className={styles.maintenanceDot}></i> Maintenance
                </span>
              </div>
            </div>

            <div className={styles.dateNavigation}>
              <button
                onClick={() => changePeriod(-1)}
                aria-label="Previous"
              >
                <Icon name="chevronLeft" size={16} />
              </button>

              <button
                onClick={() => changePeriod(1)}
                aria-label="Next"
              >
                <Icon name="chevronRight" size={16} />
              </button>
            </div>
          </div>

          {/* WEEK ROOM STATUS */}
          {view === "week" && (
            <div className={styles.roomStatusContainer}>
              <h4>Room Status for this Week</h4>

              {roomDataLoading ? (
                <p>Loading room data...</p>
              ) : roomDataError ? (
                <p className={styles.errorText}>{roomDataError}</p>
              ) : (
                <div className={styles.roomGrid}>
                  {rooms.map((room) => {
                    const status = getRoomStatus(
                      room,
                      allocations,
                      weekDates[0]
                    );

                    return (
                      <div
                        key={room.id}
                        className={`${styles.roomCard} ${
                          styles[status.status]
                        }`}
                      >
                        <div className={styles.roomInfo}>
                          <strong>{room.name}</strong>
                          <span>{room.building?.name}</span>
                        </div>

                        <span
                          className={`${styles.roomStatusBadge} ${
                            styles[status.status]
                          }`}
                        >
                          {status.label}
                        </span>

                        {status.time && (
                          <span className={styles.roomTime}>
                            {status.time}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* WEEK CALENDAR */}
          {view === "week" && (
            <div className={styles.weekGrid}>
              {weekDates.map((date) => {
                const dayEvents = getEvents(date);
                const today =
                  dateKey(date) === dateKey(new Date());

                const availableRooms = getAvailableRoomsForDate(
                  rooms,
                  allocations,
                  date
                );

                return (
                  <div
                    key={dateKey(date)}
                    className={`${styles.dayColumn} ${
                      today ? styles.todayColumn : ""
                    }`}
                  >
                    <div className={styles.dayHeader}>
                      <span>
                        {date.toLocaleDateString("en-US", {
                          weekday: "short",
                        })}
                      </span>

                      <strong className={today ? styles.todayNumber : ""}>
                        {date.getDate()}
                      </strong>
                    </div>

                    <div className={styles.dayEvents}>
                      {dayEvents.length === 0 && (
                        <span className={styles.noEvents}>
                          No events
                        </span>
                      )}

                      {dayEvents.map((event) => (
                        <button
                          key={event.id}
                          className={`${styles.eventCard} ${
                            styles[event.status]
                          }`}
                          onClick={() => setSelectedEvent(event)}
                        >
                          <div className={styles.eventCardHeader}>
                            <strong>{event.start}</strong>
                          </div>

                          <span className={styles.eventTitle}>
                            {event.title}
                          </span>

                          <small className={styles.eventRoom}>
                            {event.room}
                          </small>
                        </button>
                      ))}

                      {/* NEW: AVAILABLE ROOMS */}
                      {!roomDataLoading &&
                        availableRooms.length > 0 && (
                          <div className={styles.dayAvailability}>
                            <span className={styles.availabilityHeading}>
                              Available rooms
                            </span>

                            {availableRooms.map((room) => (
                              <button
                                key={room.id}
                                type="button"
                                className={styles.availableRoomButton}
                                onClick={() =>
                                  openRequestTypePopup(date, room)
                                }
                                title={`Request ${room.name}`}
                              >
                                <span>{room.name}</span>
                                <small>Request</small>
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* MONTH CALENDAR */}
          {view === "month" && (
            <div className={styles.monthGrid}>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                (day) => (
                  <div className={styles.monthDayName} key={day}>
                    {day}
                  </div>
                )
              )}

              {monthDates.map((date) => {
                const dayEvents = getEvents(date);

                const isCurrentMonth =
                  date.getMonth() === currentDate.getMonth();

                const isToday =
                  dateKey(date) === dateKey(new Date());

                const availableRoomsForDate =
                  getAvailableRoomsForDate(rooms, allocations, date);

                return (
                  <div
                    key={dateKey(date)}
                    className={`${styles.monthCell} ${
                      !isCurrentMonth ? styles.otherMonth : ""
                    }`}
                  >
                    <div className={styles.monthCellHeader}>
                      <span className={isToday ? styles.monthToday : ""}>
                        {date.getDate()}
                      </span>
                    </div>

                    <div className={styles.monthEvents}>
                      {dayEvents.map((event) => (
                        <button
                          key={event.id}
                          className={`${styles.monthEventPill} ${
                            styles[event.status]
                          }`}
                          onClick={() => setSelectedEvent(event)}
                          title={`${event.title} - ${event.room}`}
                        >
                          <span className={styles.pillTime}>
                            {event.start}
                          </span>

                          <span className={styles.pillTitle}>
                            {event.title}
                          </span>
                        </button>
                      ))}

                      {/* NEW: MONTH REQUEST BUTTON */}
                      {!roomDataLoading &&
                        isCurrentMonth &&
                        availableRoomsForDate.length > 0 && (
                          <button
                            type="button"
                            className={styles.monthRequestButton}
                            onClick={() => openRequestTypePopup(date)}
                          >
                            + Request a room
                          </button>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* EVENT DETAILS */}
          {selectedEvent && (
            <div className={styles.eventDetails}>
              <div>
                <span className={styles.sectionEyebrow}>
                  EVENT DETAILS
                </span>

                <h3>{selectedEvent.title}</h3>
                <p>{selectedEvent.subtitle}</p>
              </div>

              <button
                className={styles.closeDetails}
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
              >
                <Icon name="close" size={16} />
              </button>

              <div className={styles.eventInformation}>
                <span>
                  <Icon name="calendar" size={14} />
                  {formatDate(
                    new Date(`${selectedEvent.date}T12:00:00`)
                  )}
                </span>

                <span>
                  <Icon name="clock" size={14} />
                  {selectedEvent.start} – {selectedEvent.end}
                </span>

                <span>
                  <Icon name="door" size={14} />
                  Room: {selectedEvent.room}
                </span>

                <span>
                  <Icon name="building" size={14} />
                  {selectedEvent.building}
                </span>
              </div>

              <span
                className={`${styles.eventType} ${
                  styles[selectedEvent.status]
                }`}
              >
                {selectedEvent.status === "allocated"
                  ? "Allocated"
                  : selectedEvent.status === "maintenance"
                  ? "Under Maintenance"
                  : "Available"}
              </span>
            </div>
          )}

          <div className={styles.calendarNote}>
            <Icon name="info" size={15} />
            <p>
              Red = Allocated, Green = Available, Yellow = Under Maintenance.
            </p>
          </div>
        </section>

        {/* QUICK ACTIONS */}
        <section className={styles.quickSection}>
          <div className={styles.sectionHeading}>
            <div>
              <h2>Quick Actions</h2>
              <p>Access your campus services.</p>
            </div>
          </div>

          <div className={styles.actionGrid}>
            {quickActions.map((action) => (
              <Link
                href={action.link}
                key={action.title}
                className={styles.actionCard}
              >
                <div className={`${styles.actionIcon} ${styles[action.color]}`}>
                  <Icon name={action.icon} size={22} />
                </div>

                <h3>{action.title}</h3>
                <p>{action.description}</p>

                <span className={styles.actionLink}>
                  Get started
                  <Icon name="arrowRight" size={12} />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <footer className={styles.footer}>
          © 2026 LNBTI CampusFlow. All rights reserved.
        </footer>
      </main>

      {/* =====================================
          NEW: REQUEST TYPE POPUP
      ===================================== */}
      {requestPopup && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeRequestTypePopup();
            }
          }}
        >
          <section
            className={styles.requestModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="requestModalTitle"
          >
            <button
              type="button"
              className={styles.modalClose}
              onClick={closeRequestTypePopup}
              aria-label="Close popup"
            >
              <Icon name="close" size={20} />
            </button>

            <span className={styles.modalEyebrow}>
              CAMPUS ROOM BOOKING
            </span>

            <h2 id="requestModalTitle">
              What type of request do you need?
            </h2>

            <p className={styles.modalDescription}>
              Select a request type to continue with your room request.
            </p>

            <div className={styles.modalSelectionInfo}>
              <span>
                <Icon name="calendar" size={16} />
                {formatDate(
                  new Date(`${requestPopup.date}T12:00:00`)
                )}
              </span>

              <label htmlFor="requestRoom">
                <Icon name="door" size={16} />
                Select room
              </label>

              <select
                id="requestRoom"
                value={popupRoomId}
                onChange={(event) =>
                  setPopupRoomId(event.target.value)
                }
              >
                {requestPopup.rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name} — {room.building?.name || "Campus"}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.requestTypeGrid}>
              {/* LECTURER REQUEST */}
              <button
                type="button"
                className={styles.requestTypeCard}
                onClick={() => continueToRoomRequest("LECTURE")}
              >
                <span
                  className={`${styles.requestTypeIcon} ${styles.requestStudent}`}
                >
                  <Icon name="graduation" size={24} />
                </span>

                <strong>Lecturer Request</strong>

                <small>
                  Request a room for lecturer-related activities.
                </small>

                <span className={styles.requestTypeAction}>
                  Continue
                  <Icon name="arrowRight" size={14} />
                </span>
              </button>

              {/* EVENT REQUEST */}
              <button
                type="button"
                className={styles.requestTypeCard}
                onClick={() => continueToRoomRequest("EVENT")}
              >
                <span
                  className={`${styles.requestTypeIcon} ${styles.requestEvent}`}
                >
                  <Icon name="calendar" size={24} />
                </span>

                <strong>Event Request</strong>

                <small>
                  Request a room for a campus event or activity.
                </small>

                <span className={styles.requestTypeAction}>
                  Continue
                  <Icon name="arrowRight" size={14} />
                </span>
              </button>

              {/* SPECIAL REQUEST */}
              <button
                type="button"
                className={styles.requestTypeCard}
                onClick={() => continueToRoomRequest("SPECIAL")}
              >
                <span
                  className={`${styles.requestTypeIcon} ${styles.requestSpecial}`}
                >
                  <Icon name="info" size={24} />
                </span>

                <strong>Special Request</strong>

                <small>
                  Request a room for a special purpose.
                </small>

                <span className={styles.requestTypeAction}>
                  Continue
                  <Icon name="arrowRight" size={14} />
                </span>
              </button>
            </div>

            <p className={styles.modalFooterNote}>
              Your selected room and date will be carried to the request form.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}