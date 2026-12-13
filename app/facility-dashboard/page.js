import { redirect } from "next/navigation";
import Link from "next/link";
import LogoutButton from "../dashboard/logout-button.js";
import { getAuthenticatedUser } from "../../lib/auth/session.js";
import { prisma } from "../../lib/prisma.js";
import FacilityOperations from "./facility-operations.js";
import DashboardNavigation from "./dashboard-navigation.js";
import {
  FACILITY_OFFICER_ROLE_NAME,
  SYSTEM_MANAGER_ROLE_NAME,
} from "../../lib/auth/roles.js";
import styles from "./facility-dashboard.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Facility Officer Dashboard | LNBTI CampusFlow",
  description: "Manage assigned facility issues, repairs, room availability, and notifications.",
};

const navigation = [
  ["Dashboard", "#overview", "grid"],
  ["Assigned Issues", "#assigned-issues", "issues"],
  ["Repair Management", "#repair-management", "activity"],
  ["Completed Repairs", "#completed-repairs", "requests"],
  ["Room Availability", "#room-management", "rooms"],
  ["Notifications", "#notifications", "profile"],
  ["My Profile", "#profile", "profile"],
];

const issueDetailsInclude = {
  building: { select: { name: true } },
  room: { select: { name: true, code: true } },
  reporter: { select: { fullName: true, email: true } },
  updates: {
    take: 3,
    orderBy: { createdAt: "desc" },
    include: { author: { select: { fullName: true } } },
  },
};

function Icon({ name, className }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    rooms: <><path d="M3 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M17 10h3a1 1 0 0 1 1 1v10M8 7h4M8 11h4M8 15h4M8 21v-3h4v3" /></>,
    issues: <><path d="M12 3 2.8 19a1.4 1.4 0 0 0 1.2 2h16a1.4 1.4 0 0 0 1.2-2L12 3Z" /><path d="M12 9v4M12 17h.01" /></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(value);
}

export default async function FacilityDashboardPage({ searchParams }) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/");

  const isFacilityOfficer = user.roles.includes(FACILITY_OFFICER_ROLE_NAME);
  const isSystemManager = user.roles.includes(SYSTEM_MANAGER_ROLE_NAME);
  if (!isFacilityOfficer || isSystemManager) redirect("/dashboard");

  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q.trim().slice(0, 100) : "";
  const userId = BigInt(user.id);

  const [roomGroups, assignments, unassignedIssueRows, rooms, notifications, unreadNotifications] = await Promise.all([
    prisma.room.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.issueAssignment.findMany({
      where: { facilityOfficerId: userId, endedAt: null },
      orderBy: { assignedAt: "desc" },
      include: { issue: { include: issueDetailsInclude } },
    }),
    prisma.issue.findMany({
      where: {
        status: "OPEN",
        assignments: { none: { endedAt: null } },
      },
      orderBy: { createdAt: "desc" },
      include: issueDetailsInclude,
    }),
    prisma.room.findMany({
      orderBy: [{ building: { name: "asc" } }, { name: "asc" }],
      include: { building: { select: { name: true } } },
    }),
    prisma.notification.findMany({
      where: { userId },
      take: 8,
      orderBy: { createdAt: "desc" },
      select: { id: true, type: true, title: true, message: true, isRead: true, createdAt: true },
    }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  const latestRoomAvailabilityEvents = await prisma.activityLog.findMany({
    where: {
      entityType: "ROOM",
      entityId: { in: rooms.filter((room) => room.status === "UNAVAILABLE").map((room) => room.id.toString()) },
      action: { in: ["Blocked room", "Restored room availability"] },
    },
    orderBy: { createdAt: "desc" },
    select: { entityId: true, action: true, details: true },
  });
  const latestRoomEventById = new Map();
  for (const event of latestRoomAvailabilityEvents) {
    if (event.entityId && !latestRoomEventById.has(event.entityId)) latestRoomEventById.set(event.entityId, event);
  }

  const countByStatus = (groups, status) => groups.find((group) => group.status === status)?._count._all ?? 0;
  const uniqueAssignments = [...new Map(assignments.map((assignment) => [assignment.issue.id.toString(), assignment])).values()];
  const assignedIssueRows = uniqueAssignments.map(({ issue }) => issue);
  const countAssignedStatus = (statuses) => assignedIssueRows.filter((issue) => statuses.includes(issue.status)).length;
  const blockedRooms = countByStatus(roomGroups, "UNAVAILABLE");
  const pendingIssues = countAssignedStatus(["OPEN", "ASSIGNED"]);
  const inProgressIssues = countAssignedStatus(["IN_PROGRESS"]);
  const completedIssues = countAssignedStatus(["RESOLVED", "CLOSED"]);

  const summary = [
    ["Total assigned issues", assignedIssueRows.length, "assigned to you", "#4B237A", "issues"],
    ["Pending issues", pendingIssues, "open or awaiting repair", "#E85D55", "activity"],
    ["In progress repairs", inProgressIssues, "currently being repaired", "#40866B", "activity"],
    ["Completed repairs", completedIssues, "resolved or closed", "#526E9B", "grid"],
    ["Currently blocked rooms", blockedRooms, "temporarily unavailable", "#E85D55", "rooms"],
  ];
  const toDashboardIssue = (issue, assignment = null, canClaim = false) => ({
    assignmentId: assignment?.id.toString() ?? `unassigned-${issue.id}`,
    issueId: issue.id.toString(),
    title: issue.title,
    description: issue.description,
    priority: issue.priority,
    status: issue.status,
    location: [issue.building.name, issue.room ? `${issue.room.name} (${issue.room.code})` : null].filter(Boolean).join(" · "),
    requester: issue.reporter.fullName,
    requesterEmail: issue.reporter.email,
    createdAt: issue.createdAt.toISOString(),
    assignedAt: assignment?.assignedAt.toISOString() ?? null,
    canClaim,
    resolvedAt: issue.resolvedAt?.toISOString() ?? null,
    updates: issue.updates.map((update) => ({
      id: update.id.toString(),
      status: update.status,
      comment: update.comment,
      createdAt: update.createdAt.toISOString(),
      author: update.author.fullName,
    })),
  });
  const assignedIssues = uniqueAssignments.map(({ id, assignedAt, issue }) =>
    toDashboardIssue(issue, { id, assignedAt }),
  );
  const unassignedIssues = unassignedIssueRows.map((issue) => toDashboardIssue(issue, null, true));
  const roomList = rooms.map((room) => ({
    id: room.id.toString(),
    buildingId: room.buildingId.toString(),
    name: room.name,
    code: room.code,
    building: room.building.name,
    capacity: room.capacity,
    status: room.status,
    canRestore: latestRoomEventById.get(room.id.toString())?.action === "Blocked room" &&
      latestRoomEventById.get(room.id.toString())?.details?.previousStatus === "AVAILABLE",
  }));
  const notificationList = notifications.map((notification) => ({
    id: notification.id.toString(),
    type: notification.type,
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    createdAt: notification.createdAt.toISOString(),
  }));

  return (
    <div className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="#overview" aria-label="LNBTI CampusFlow overview">
          <span className={styles.logoMark}>LNBTI</span>
          <span className={styles.brandName}><strong>LNBTI</strong><small>CampusFlow</small></span>
        </Link>
        <p className={styles.navLabel}>WORKSPACE</p>
        <DashboardNavigation items={navigation} pendingIssues={pendingIssues} />
        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarProfile}>
            <span className={styles.avatar}>{initials(user.fullName)}</span>
            <span className={styles.sidebarIdentity}><strong>{user.fullName}</strong><small>Facility Officer</small></span>
          </div>
          <div className={styles.sidebarLogout}><LogoutButton /></div>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.welcome}>
            <p className={styles.eyebrow}>FACILITY WORKSPACE</p>
            <h1>Welcome back, {user.fullName.split(" ")[0]}</h1>
            <p>Here&apos;s what&apos;s happening across campus today.</p>
          </div>
          <div className={styles.topActions}>
            <form className={styles.search} action="#assigned-issues" method="get">
              <Icon name="search" className={styles.searchIcon} />
              <input type="search" name="q" placeholder="Search assigned issues" defaultValue={query} aria-label="Search assigned issues" />
              <button type="submit">Search</button>
            </form>
            <a className={styles.notificationButton} href="#notifications" aria-label={`${unreadNotifications} unread notifications`}>
              <Icon name="bell" />
              {unreadNotifications > 0 && <span className={styles.notificationDot} />}
            </a>
            <span className={styles.topAvatar} aria-label={user.fullName}>{initials(user.fullName)}</span>
          </div>
        </header>

        <section className={styles.content} id="overview" aria-labelledby="overview-heading">
          <div className={styles.sectionHeading}>
            <div><p className={styles.sectionEyebrow}>AT A GLANCE</p><h2 id="overview-heading">Overview</h2></div>
            <span className={styles.today}>{formatDate(new Date())}</span>
          </div>

          <div className={styles.summaryGrid}>
            {summary.map(([label, value, note, color, icon]) => (
              <article className={styles.summaryCard} key={label}>
                <div className={styles.summaryTop}><span>{label}</span><span className={styles.summaryIcon} style={{ "--icon-color": color }}><Icon name={icon} /></span></div>
                <strong className={styles.summaryValue}>{value}</strong>
                <span className={styles.summaryNote}>{note}</span>
              </article>
            ))}
          </div>

          <nav className={styles.quickActions} aria-label="Quick actions">
            <span>Quick actions</span>
            <a href="#assigned-issues">Review assigned issues <Icon name="arrow" /></a>
            <a href="#repair-management">Record repair progress <Icon name="arrow" /></a>
            <a href="#room-management">Manage room availability <Icon name="arrow" /></a>
          </nav>

          <FacilityOperations
            issues={assignedIssues}
            unassignedIssues={unassignedIssues}
            rooms={roomList}
            notifications={notificationList}
            unreadNotificationCount={unreadNotifications}
            initialQuery={query}
          />

          <section className={styles.profileSection} id="profile" aria-labelledby="profile-heading">
            <div><p className={styles.sectionEyebrow}>ACCOUNT</p><h2 id="profile-heading">My Profile</h2></div>
            <dl>
              <div><dt>Full name</dt><dd>{user.fullName}</dd></div>
              <div><dt>Email address</dt><dd>{user.email}</dd></div>
              <div><dt>Role</dt><dd>{FACILITY_OFFICER_ROLE_NAME}</dd></div>
            </dl>
          </section>

          <footer className={styles.footer}><span>LNBTI CampusFlow</span><span>Facility Operations</span></footer>
        </section>
      </main>
    </div>
  );
}