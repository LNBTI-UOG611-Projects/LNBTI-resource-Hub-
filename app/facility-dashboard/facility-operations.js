"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./facility-dashboard.module.css";

function displayStatus(status) {
  if (status === "OPEN" || status === "ASSIGNED") return "Pending";
  if (status === "IN_PROGRESS") return "In progress";
  if (status === "RESOLVED" || status === "CLOSED") return "Completed";
  return status.replaceAll("_", " ").toLowerCase();
}

function statusClass(status) {
  const key = status === "OPEN" || status === "ASSIGNED" ? "PENDING" : status;
  return `${styles.status} ${styles[`status${key.replaceAll("_", "")}`] ?? ""}`;
}

function roomStatusClass(status) {
  const className = `room${status[0]}${status.slice(1).toLowerCase()}`;
  return `${styles.roomStatus} ${styles[className] ?? styles.roomUnavailable}`;
}

function formatDate(value) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function RequestFeedback({ message, error }) {
  if (!message) return null;
  return <p className={error ? styles.actionError : styles.actionSuccess} role={error ? "alert" : "status"}>{message}</p>;
}

function IssueCard({ issue, canClaim = false }) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState(issue.status === "OPEN" ? "ASSIGNED" : "IN_PROGRESS");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const completed = issue.status === "RESOLVED" || issue.status === "CLOSED";
  const editable = ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(issue.status);
  const completion = issue.updates.find((update) => update.status === "RESOLVED");
  useEffect(() => {
    setNextStatus(issue.status === "OPEN" ? "ASSIGNED" : "IN_PROGRESS");
  }, [issue.status]);
  const statusOptions = issue.status === "OPEN"
    ? [["ASSIGNED", "Pending"], ["IN_PROGRESS", "In progress"]]
    : issue.status === "ASSIGNED"
      ? [["IN_PROGRESS", "In progress"]]
      : [["IN_PROGRESS", "In progress"], ["RESOLVED", "Completed repair"]];

  async function submitUpdate(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch(`/api/facility/issues/${issue.issueId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, comment }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Update could not be saved.");
      setComment("");
      setMessage(result.message);
      router.refresh();
    } catch (submitError) {
      setError(true);
      setMessage(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  async function claimIssue() {
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch(`/api/facility/issues/${issue.issueId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ASSIGNED", comment: "Claimed from the shared unassigned issue queue." }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Issue could not be claimed.");
      setMessage(result.message);
      router.refresh();
    } catch (claimError) {
      setError(true);
      setMessage(claimError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={styles.issueCard} aria-busy={busy}>
      <div className={styles.issueCardHeader}>
        <div className={styles.issueTitleBlock}>
          <span className={styles.issueReference}>ISSUE-{issue.issueId.padStart(4, "0")}</span>
          <h3>{issue.title}</h3>
        </div>
        <div className={styles.issueBadges}>
          <span className={`${styles.priority} ${styles[`priority${issue.priority}`] ?? ""}`}>{issue.priority.toLowerCase()}</span>
          <span className={statusClass(issue.status)}>{displayStatus(issue.status)}</span>
        </div>
      </div>
      <div className={styles.issueSummary}>
        <span>{issue.location}</span>
        <span>Reported {formatDate(issue.createdAt)}</span>
      </div>
      <details className={styles.issueDetails}>
        <summary>Open issue details</summary>
        <p className={styles.issueDescription}>{issue.description}</p>
        <dl className={styles.issueMeta}>
          <div><dt>Location</dt><dd>{issue.location}</dd></div>
          <div><dt>Reported by</dt><dd>{issue.requester} ({issue.requesterEmail})</dd></div>
          <div><dt>Reported</dt><dd>{formatDate(issue.createdAt)}</dd></div>
          <div><dt>Assigned</dt><dd>{formatDate(issue.assignedAt)}</dd></div>
        </dl>
        {issue.updates.length > 0 && (
          <ol className={styles.issueHistory}>
            {issue.updates.map((update) => (
              <li key={update.id}>
                <strong>{update.status ? displayStatus(update.status) : "Work note"}</strong>
                <span>{update.comment}</span>
                <time dateTime={update.createdAt}>{formatDateTime(update.createdAt)} · {update.author}</time>
              </li>
            ))}
          </ol>
        )}
      </details>

      {completed && (
        <div className={styles.completionRecord}>
          <strong>Repair completed · {formatDate(issue.resolvedAt)}</strong>
          <p>{completion?.comment ?? "Completion status recorded."}</p>
        </div>
      )}

      {canClaim && (
        <button className={styles.primaryAction} type="button" onClick={claimIssue} disabled={busy}>
          {busy ? "Claiming…" : "Claim issue"}
        </button>
      )}

      {editable && !canClaim && (
        <form className={styles.repairForm} onSubmit={submitUpdate}>
          <label>
            Repair status
            <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} disabled={busy}>
              {statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className={styles.repairDetails}>
            {nextStatus === "RESOLVED" ? "Completion details" : "Work note"}
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={nextStatus === "RESOLVED" ? "Describe the repair completed (at least 8 characters)" : "Add a progress note (optional)"}
              maxLength={2000}
              minLength={nextStatus === "RESOLVED" ? 8 : undefined}
              required={nextStatus === "RESOLVED"}
              disabled={busy}
              rows={2}
            />
          </label>
          <button className={styles.primaryAction} type="submit" disabled={busy}>
            {busy ? "Saving…" : nextStatus === "RESOLVED" ? "Record completed repair" : "Save repair update"}
          </button>
        </form>
      )}
      <RequestFeedback message={message} error={error} />
    </article>
  );
}

function RoomCard({ room }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const canBlock = room.status === "AVAILABLE";
  const canUnblock = room.status === "UNAVAILABLE" && room.canRestore;

  async function updateRoomAvailability(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch(`/api/facility/rooms/${room.id}/block`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: canUnblock ? "UNBLOCK" : "BLOCK", reason }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Room status could not be changed.");
      setReason("");
      setMessage(result.message);
      router.refresh();
    } catch (submitError) {
      setError(true);
      setMessage(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={styles.roomCard} aria-busy={busy}>
      <div className={styles.roomMain}>
        <span className={styles.roomGlyph} aria-hidden="true">R</span>
        <div><h3>{room.name} <span>{room.code}</span></h3><p>{room.building} · capacity {room.capacity}</p></div>
      </div>
      <span className={roomStatusClass(room.status)}>{room.status.toLowerCase().replaceAll("_", " ")}</span>
      {(canBlock || canUnblock) && (
        <details className={styles.blockDetails}>
          <summary>{canUnblock ? "Restore availability" : "Block room"}</summary>
          <form onSubmit={updateRoomAvailability}>
            <label htmlFor={`reason-${room.id}`}>{canUnblock ? "Reason for restoring availability" : "Reason for temporary closure"}</label>
            <textarea id={`reason-${room.id}`} value={reason} onChange={(event) => setReason(event.target.value)} minLength={8} maxLength={1000} required disabled={busy} rows={2} placeholder={canUnblock ? "Describe why the room can reopen" : "Describe the safety or maintenance reason"} />
            <button className={styles.secondaryAction} type="submit" disabled={busy}>{busy ? "Saving…" : canUnblock ? "Mark available" : "Mark unavailable"}</button>
          </form>
        </details>
      )}
      <RequestFeedback message={message} error={error} />
    </article>
  );
}

function NotificationCard({ notification }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function markAsRead() {
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch(`/api/facility/notifications/${notification.id}/read`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Notification could not be updated.");
      setMessage(result.message);
      router.refresh();
    } catch (requestError) {
      setError(true);
      setMessage(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`${styles.notificationCard} ${notification.isRead ? "" : styles.notificationUnread}`} aria-busy={busy}>
      <div><span className={styles.issueReference}>{notification.type.toLowerCase()}</span><h3>{notification.title}</h3><p>{notification.message}</p><time dateTime={notification.createdAt}>{formatDateTime(notification.createdAt)}</time></div>
      {!notification.isRead && <button type="button" className={styles.textAction} onClick={markAsRead} disabled={busy}>{busy ? "Saving…" : "Mark as read"}</button>}
      <RequestFeedback message={message} error={error} />
    </article>
  );
}

export default function FacilityOperations({ issues, unassignedIssues, rooms, notifications, unreadNotificationCount, initialQuery = "" }) {
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [completedQuery, setCompletedQuery] = useState("");
  const [completedStatus, setCompletedStatus] = useState("ALL");
  useEffect(() => setQuery(initialQuery), [initialQuery]);
  const activeIssues = issues.filter((issue) => !["RESOLVED", "CLOSED"].includes(issue.status));
  const completedIssues = issues.filter((issue) => ["RESOLVED", "CLOSED"].includes(issue.status));
  const normalized = query.trim().toLowerCase();
  const filteredIssues = activeIssues.filter((issue) => {
    const matchesQuery = !normalized || [issue.title, issue.description, issue.location, issue.priority].some((value) => value.toLowerCase().includes(normalized));
    const matchesStatus = statusFilter === "ALL" || (statusFilter === "PENDING" && ["OPEN", "ASSIGNED"].includes(issue.status)) || issue.status === statusFilter;
    return matchesQuery && matchesStatus;
  });
  const filteredUnassignedIssues = unassignedIssues.filter((issue) => {
    const matchesQuery = !normalized || [issue.title, issue.description, issue.location, issue.priority, issue.requester].some((value) => value.toLowerCase().includes(normalized));
    return matchesQuery;
  });
  const normalizedCompletedQuery = completedQuery.trim().toLowerCase();
  const filteredCompletedIssues = completedIssues.filter((issue) => {
    const matchesQuery = !normalizedCompletedQuery || [issue.title, issue.description, issue.location, issue.requester].some((value) => value.toLowerCase().includes(normalizedCompletedQuery));
    const matchesStatus = completedStatus === "ALL" || issue.status === completedStatus;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className={styles.operationsGrid}>
      <section className={styles.operationsPanel} id="assigned-issues" aria-labelledby="assigned-heading">
        <div className={styles.operationsHeader}>
          <div><p className={styles.sectionEyebrow}>YOUR WORK QUEUE</p><h2 id="assigned-heading">Assigned issues</h2><p>Only issues actively assigned to your account are shown, with recent assignments first.</p></div>
          <span className={styles.queueCount}>{activeIssues.length} active</span>
        </div>
        <div className={styles.issueFilters} id="repair-management">
          <label><span className={styles.visuallyHidden}>Search assigned issues</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, location or details" /></label>
          <label><span className={styles.visuallyHidden}>Filter issues by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All active</option><option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option></select></label>
        </div>
        <div className={styles.unassignedQueue}>
          <div className={styles.operationsHeader}>
            <div><p className={styles.sectionEyebrow}>SHARED INBOX</p><h2>Unassigned issues</h2><p>Open issues are visible to all Facility Officers. Claim an issue to take ownership before updating its repair status.</p></div>
            <span className={styles.queueCount}>{unassignedIssues.length} available</span>
          </div>
          {filteredUnassignedIssues.length ? <div className={styles.issueList}>{filteredUnassignedIssues.map((issue) => <IssueCard key={issue.assignmentId} issue={issue} canClaim />)}</div> : <p className={styles.emptyOperations}>{unassignedIssues.length ? "No unassigned issues match your search." : "There are no unassigned open issues."}</p>}
        </div>
        {filteredIssues.length ? <div className={styles.issueList}>{filteredIssues.map((issue) => <IssueCard key={issue.assignmentId} issue={issue} />)}</div> : <p className={styles.emptyOperations}>{activeIssues.length ? "No assigned issues match those filters." : "There are no active issues assigned to you."}</p>}
      </section>

      <section className={styles.operationsPanel} id="completed-repairs" aria-labelledby="completed-heading">
        <div className={styles.operationsHeader}>
          <div><p className={styles.sectionEyebrow}>REPAIR HISTORY</p><h2 id="completed-heading">Completed repairs</h2><p>Completion notes and dates from your current assignments.</p></div>
          <span className={styles.queueCount}>{completedIssues.length} repairs</span>
        </div>
        {completedIssues.length > 0 && (
          <div className={styles.issueFilters}>
            <label><span className={styles.visuallyHidden}>Search completed repairs</span><input type="search" value={completedQuery} onChange={(event) => setCompletedQuery(event.target.value)} placeholder="Search completed repairs" /></label>
            <label><span className={styles.visuallyHidden}>Filter completed repairs by status</span><select value={completedStatus} onChange={(event) => setCompletedStatus(event.target.value)}><option value="ALL">All completed</option><option value="RESOLVED">Resolved</option><option value="CLOSED">Closed</option></select></label>
          </div>
        )}
        {filteredCompletedIssues.length ? <div className={styles.issueList}>{filteredCompletedIssues.map((issue) => <IssueCard key={issue.assignmentId} issue={issue} />)}</div> : <p className={styles.emptyOperations}>{completedIssues.length ? "No completed repairs match those filters." : "Completed repairs will appear here after you record them."}</p>}
      </section>

      <section className={styles.operationsPanel} id="room-management" aria-labelledby="rooms-heading">
        <div className={styles.operationsHeader}>
          <div><p className={styles.sectionEyebrow}>SPACE AVAILABILITY</p><h2 id="rooms-heading">Room availability</h2><p>Temporarily block a room with a recorded reason.</p></div>
          <span className={styles.queueCount}>{rooms.length} rooms</span>
        </div>
        {rooms.length ? <div className={styles.roomList}>{rooms.map((room) => <RoomCard key={room.id} room={room} />)}</div> : <p className={styles.emptyOperations}>No rooms are currently available to manage.</p>}
      </section>

      <section className={styles.operationsPanel} id="notifications" aria-labelledby="notifications-heading">
        <div className={styles.operationsHeader}>
          <div><p className={styles.sectionEyebrow}>UPDATES</p><h2 id="notifications-heading">Notifications</h2><p>Notifications for your Facility Officer account.</p></div>
          <span className={styles.queueCount}>{unreadNotificationCount} unread</span>
        </div>
        {notifications.length ? <div className={styles.notificationList}>{notifications.map((notification) => <NotificationCard key={notification.id} notification={notification} />)}</div> : <p className={styles.emptyOperations}>You have no notifications.</p>}
      </section>
    </div>
  );
}
