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

const navigation = [
  ["Dashboard", "#overview", "grid"],
  ["Assigned Issues", "#assigned-issues", "issues"],
  ["Repair Management", "#repair-management", "activity"],
  ["Completed Repairs", "#completed-repairs", "requests"],
  ["Room Management", "#room-management", "rooms"],
  ["Resource Requests", "#resource-requests", "requests"],
  ["My Profile", "#profile", "profile"],
];

function Icon({ name, className }) {
  const paths = {
    equipment: <><path d="M14 7 7 14a3 3 0 0 0 4 4l7-7a3 3 0 0 0-4-4Z" /><path d="m12 9 3 3M5 19l-2 2M19 5l2-2" /></>,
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

function statusClass(status) {
  return `${styles.status} ${styles[`status${status.replaceAll("_", "")}`] ?? ""}`;
}

export default async function FacilityDashboardPage({ searchParams }) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/");

  const isFacilityOfficer = user.roles.includes(FACILITY_OFFICER_ROLE_NAME);
  const isSystemManager = user.roles.includes(SYSTEM_MANAGER_ROLE_NAME);
  if (!isFacilityOfficer || isSystemManager) redirect("/dashboard");

  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q.trim().slice(0, 100) : "";
  const isValidRequestId = /^\d{1,19}$/.test(query) && BigInt(query) <= 9_223_372_036_854_775_807n;
  const requestFilters = query
    ? {
        OR: [
          ...(isValidRequestId ? [{ id: BigInt(query) }] : []),
          { requester: { fullName: { contains: query, mode: "insensitive" } } },
          { items: { some: { resource: { name: { contains: query, mode: "insensitive" } } } } },
        ],
      }
    : undefined;
  const userId = BigInt(user.id);

  const [recentRequests, recentActivities, roomCount, pendingRoomRequests, equipmentCount, availableEquipment, unreadNotifications, totalAssignedIssues, pendingIssues, inProgressIssues, completedRepairs, assignments, rooms] = await Promise.all([
    prisma.resourceRequest.findMany({
      where: requestFilters,
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        requester: { select: { fullName: true } },
        items: { include: { resource: { select: { name: true } } } },
      },
    }),
    prisma.activityLog.findMany({
      where: { actorId: userId },
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { fullName: true } } },
    }),
    prisma.room.count(),
    prisma.roomRequest.count({ where: { status: "PENDING" } }),
    prisma.resource.count(),
    prisma.resource.count({ where: { status: "AVAILABLE" } }),
    prisma.notification.count({ where: { userId, isRead: false } }),
    prisma.issueAssignment.count({ where: { facilityOfficerId: userId, endedAt: null } }),
    prisma.issueAssignment.count({ where: { facilityOfficerId: userId, endedAt: null, issue: { status: { in: ["OPEN", "ASSIGNED"] } } } }),
    prisma.issueAssignment.count({ where: { facilityOfficerId: userId, endedAt: null, issue: { status: "IN_PROGRESS" } } }),
    prisma.issueUpdate.count({ where: { authorId: userId, status: { in: ["RESOLVED", "CLOSED"] }, assignment: { facilityOfficerId: userId } } }),
    prisma.issueAssignment.findMany({
      where: { facilityOfficerId: userId, endedAt: null },
      orderBy: { assignedAt: "desc" },
      include: {
        issue: {
          include: {
            building: { select: { name: true } },
            room: { select: { name: true, code: true } },
            updates: {
              take: 3,
              orderBy: { createdAt: "desc" },
              include: { author: { select: { fullName: true } } },
            },
          },
        },
      },
    }),
    prisma.room.findMany({
      where: { status: { not: "RETIRED" } },
      take: 100,
      orderBy: [{ building: { name: "asc" } }, { name: "asc" }],
      include: { building: { select: { name: true } } },
    }),
  ]);

  const summary = [
    ["Total assigned issues", totalAssignedIssues, "currently assigned to you", "#63368B", "issues"],
    ["Pending issues", pendingIssues, "awaiting repair", "#ED2632", "activity"],
    ["In progress", inProgressIssues, "being worked on", "#40866B", "equipment"],
    ["Completed repairs", completedRepairs, "recorded by you", "#526E9B", "grid"],
  ];
  const assignedIssues = assignments.map(({ id, assignedAt, issue }) => ({
    assignmentId: id.toString(),
    issueId: issue.id.toString(),
    title: issue.title,
    description: issue.description,
    priority: issue.priority,
    status: issue.status,
    location: [issue.building.name, issue.room ? `${issue.room.name} (${issue.room.code})` : null].filter(Boolean).join(" · "),
    createdAt: issue.createdAt.toISOString(),
    assignedAt: assignedAt.toISOString(),
    resolvedAt: issue.resolvedAt?.toISOString() ?? null,
    updates: issue.updates.map((update) => ({
      id: update.id.toString(),
      status: update.status,
      comment: update.comment,
      createdAt: update.createdAt.toISOString(),
      author: update.author.fullName,
    })),
  }));
  const roomList = rooms.map((room) => ({
    id: room.id.toString(),
    name: room.name,
    code: room.code,
    building: room.building.name,
    status: room.status,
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
          <div className={styles.sidebarProfile} id="profile">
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
            <form className={styles.search} action="#resource-requests" method="get">
              <Icon name="search" className={styles.searchIcon} />
              <input type="search" name="q" placeholder="Search requests or people" defaultValue={query} aria-label="Search requests or people" />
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

          <FacilityOperations issues={assignedIssues} rooms={roomList} />

          <div className={styles.contentGrid}>
            <section className={styles.panel} id="resource-requests" aria-labelledby="requests-heading">
              <div className={styles.panelHeading}>
                <div><p className={styles.sectionEyebrow}>LATEST ACTIVITY</p><h2 id="requests-heading">Recent resource requests</h2></div>
                <a className={styles.textLink} href="#resource-requests">View all <Icon name="arrow" /></a>
              </div>
              {query && <p className={styles.searchNote}>Showing matches for &ldquo;{query}&rdquo;. <Link href="#resource-requests">Clear search</Link></p>}
              <div className={styles.tableWrap}>
                <table className={styles.requestTable}>
                  <thead><tr><th>Request</th><th>Requester</th><th>Resource</th><th>Date</th><th>Status</th></tr></thead>
                  <tbody>
                    {recentRequests.map((request) => (
                      <tr key={request.id.toString()}>
                        <td className={styles.requestId}>REQ-{request.id.toString().padStart(4, "0")}</td>
                        <td>{request.requester.fullName}</td>
                        <td>{request.items.map(({ resource }) => resource.name).join(", ") || "Awaiting item details"}</td>
                        <td>{formatDate(request.createdAt)}</td>
                        <td><span className={statusClass(request.status)}>{request.status.replaceAll("_", " ").toLowerCase()}</span></td>
                      </tr>
                    ))}
                    {recentRequests.length === 0 && <tr><td className={styles.emptyState} colSpan="5">{query ? "No requests match this search." : "No resource requests have been submitted yet."}</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={`${styles.panel} ${styles.activityPanel}`} id="recent-activities" aria-labelledby="activity-heading">
              <div className={styles.panelHeading}>
                <div><p className={styles.sectionEyebrow}>CAMPUS UPDATES</p><h2 id="activity-heading">Recent activities</h2></div>
                <Icon name="activity" className={styles.headingIcon} />
              </div>
              {recentActivities.length ? (
                <ul className={styles.activityList}>
                  {recentActivities.map((activity) => (
                    <li key={activity.id.toString()}>
                      <span className={styles.activityMarker} />
                      <div><p><strong>{activity.actor?.fullName ?? "CampusFlow"}</strong> {activity.action.toLowerCase()} <span>{activity.entityType.toLowerCase()}</span></p><time dateTime={activity.createdAt.toISOString()}>{formatDate(activity.createdAt)}</time></div>
                    </li>
                  ))}
                </ul>
              ) : <p className={styles.emptyActivity}>No activity has been recorded yet.</p>}
            </section>
          </div>

          <section className={styles.quickSection} aria-labelledby="quick-heading">
            <div className={styles.panelHeading}><div><p className={styles.sectionEyebrow}>OPERATIONS</p><h2 id="quick-heading">Management snapshot</h2></div></div>
            <div className={styles.quickGrid}>
              <article className={styles.quickCard} id="room-management"><span className={`${styles.quickIcon} ${styles.quickPurple}`}><Icon name="rooms" /></span><div><h3>Room management</h3><p>{roomCount} rooms across campus</p><strong>{pendingRoomRequests} pending room requests</strong></div><a href="#room-management" aria-label="Room management details"><Icon name="arrow" /></a></article>
              <article className={styles.quickCard} id="equipment-management"><span className={`${styles.quickIcon} ${styles.quickRed}`}><Icon name="equipment" /></span><div><h3>Equipment management</h3><p>{equipmentCount} registered resources</p><strong>{availableEquipment} currently available</strong></div><a href="#equipment-management" aria-label="Equipment management details"><Icon name="arrow" /></a></article>
              <article className={styles.quickCard}><span className={`${styles.quickIcon} ${styles.quickGold}`}><Icon name="issues" /></span><div><h3>Assigned issue queue</h3><p>{totalAssignedIssues} active assignments</p><strong>{pendingIssues + inProgressIssues} need attention</strong></div><a href="#assigned-issues" aria-label="View assigned issues"><Icon name="arrow" /></a></article>
            </div>
          </section>

          <section className={styles.notificationStrip} id="notifications">
            <span className={styles.notificationStripIcon}><Icon name="bell" /></span>
            <div><strong>Notifications</strong><p>{unreadNotifications ? `${unreadNotifications} unread notification${unreadNotifications === 1 ? "" : "s"} in your account.` : "You’re all caught up. No unread notifications."}</p></div>
            <a href="#profile" aria-label="View your profile"><Icon name="arrow" /></a>
          </section>

          <footer className={styles.footer}><span>LNBTI CampusFlow</span><span>Facility Operations</span><span>{user.fullName} · {user.email}</span></footer>
        </section>
      </main>
    </div>
  );
}