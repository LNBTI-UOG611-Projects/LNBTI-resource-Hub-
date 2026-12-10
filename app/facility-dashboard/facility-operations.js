"use client";

import { useState } from "react";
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

function formatDate(value) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

function IssueCard({ issue }) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState(
    issue.status === "IN_PROGRESS" ? "IN_PROGRESS" : issue.status === "RESOLVED" || issue.status === "CLOSED" ? "RESOLVED" : "ASSIGNED",
  );
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const completed = issue.status === "RESOLVED" || issue.status === "CLOSED";
  const editable = ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(issue.status);
  const completion = issue.updates.find((update) => update.status === "RESOLVED");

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

  return (
    <article className={styles.issueCard}>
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
      <p className={styles.issueDescription}>{issue.description}</p>
      <dl className={styles.issueMeta}>
        <div><dt>Location</dt><dd>{issue.location}</dd></div>
        <div><dt>Reported</dt><dd>{formatDate(issue.createdAt)}</dd></div>
        <div><dt>Assigned</dt><dd>{formatDate(issue.assignedAt)}</dd></div>
      </dl>

      {completed && (
        <div className={styles.completionRecord}>
          <strong>Repair completed · {formatDate(issue.resolvedAt)}</strong>
          <p>{completion?.comment ?? "Completion status recorded."}</p>
        </div>
      )}

      {editable && (
        <form className={styles.repairForm} onSubmit={submitUpdate}>
          <label>
            Repair status
            <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} disabled={busy}>
              <option value="ASSIGNED">Pending</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="RESOLVED">Completed repair</option>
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
          {message && <p className={error ? styles.actionError : styles.actionSuccess} role={error ? "alert" : "status"}>{message}</p>}
        </form>
      )}
    </article>
  );
}

function RoomCard({ room }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const canBlock = room.status !== "UNAVAILABLE" && room.status !== "RETIRED";

  async function blockRoom(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch(`/api/facility/rooms/${room.id}/block`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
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
    <article className={styles.roomCard}>
      <div className={styles.roomMain}>
        <span className={styles.roomGlyph} aria-hidden="true">R</span>
        <div><h3>{room.name} <span>{room.code}</span></h3><p>{room.building}</p></div>
      </div>
      <span className={`${styles.roomStatus} ${room.status === "AVAILABLE" ? styles.roomAvailable : styles.roomUnavailable}`}>{room.status.toLowerCase()}</span>
      {canBlock && (
        <details className={styles.blockDetails}>
          <summary>Block room</summary>
          <form onSubmit={blockRoom}>
            <label htmlFor={`reason-${room.id}`}>Reason for temporary closure</label>
            <textarea id={`reason-${room.id}`} value={reason} onChange={(event) => setReason(event.target.value)} minLength={8} maxLength={1000} required disabled={busy} rows={2} placeholder="Describe the safety or maintenance reason" />
            <button className={styles.secondaryAction} type="submit" disabled={busy}>{busy ? "Saving…" : "Mark unavailable"}</button>
          </form>
        </details>
      )}
      {message && <p className={error ? styles.actionError : styles.actionSuccess} role={error ? "alert" : "status"}>{message}</p>}
    </article>
  );
}

export default function FacilityOperations({ issues, rooms }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const activeIssues = issues.filter((issue) => !["RESOLVED", "CLOSED"].includes(issue.status));
  const completedIssues = issues.filter((issue) => ["RESOLVED", "CLOSED"].includes(issue.status));
  const normalized = query.trim().toLowerCase();
  const filteredIssues = activeIssues.filter((issue) => {
    const matchesQuery = !normalized || [issue.title, issue.description, issue.location, issue.priority].some((value) => value.toLowerCase().includes(normalized));
    const matchesStatus = statusFilter === "ALL" || (statusFilter === "PENDING" && ["OPEN", "ASSIGNED"].includes(issue.status)) || issue.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className={styles.operationsGrid}>
      <section className={styles.operationsPanel} id="assigned-issues" aria-labelledby="assigned-heading">
        <div className={styles.operationsHeader}>
          <div><p className={styles.sectionEyebrow}>YOUR WORK QUEUE</p><h2 id="assigned-heading">Assigned issues</h2><p>Only issues actively assigned to your account are shown.</p></div>
          <span className={styles.queueCount}>{activeIssues.length} active</span>
        </div>
        <div className={styles.issueFilters} id="repair-management">
          <label><span className={styles.visuallyHidden}>Search assigned issues</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, location or details" /></label>
          <label><span className={styles.visuallyHidden}>Filter issues by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All active</option><option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option></select></label>
        </div>
        {filteredIssues.length ? <div className={styles.issueList}>{filteredIssues.map((issue) => <IssueCard key={issue.assignmentId} issue={issue} />)}</div> : <p className={styles.emptyOperations}>{activeIssues.length ? "No assigned issues match those filters." : "There are no active issues assigned to you."}</p>}
      </section>

      <section className={styles.operationsPanel} id="completed-repairs" aria-labelledby="completed-heading">
        <div className={styles.operationsHeader}>
          <div><p className={styles.sectionEyebrow}>REPAIR HISTORY</p><h2 id="completed-heading">Completed repairs</h2><p>Completion notes and dates from your current assignments.</p></div>
          <span className={styles.queueCount}>{completedIssues.length} repairs</span>
        </div>
        {completedIssues.length ? <div className={styles.issueList}>{completedIssues.map((issue) => <IssueCard key={issue.assignmentId} issue={issue} />)}</div> : <p className={styles.emptyOperations}>Completed repairs will appear here after you record them.</p>}
      </section>

      <section className={styles.operationsPanel} id="room-management" aria-labelledby="rooms-heading">
        <div className={styles.operationsHeader}>
          <div><p className={styles.sectionEyebrow}>SPACE AVAILABILITY</p><h2 id="rooms-heading">Room management</h2><p>Temporarily block a room with a recorded reason.</p></div>
          <span className={styles.queueCount}>{rooms.length} rooms</span>
        </div>
        {rooms.length ? <div className={styles.roomList}>{rooms.map((room) => <RoomCard key={room.id} room={room} />)}</div> : <p className={styles.emptyOperations}>No rooms are currently available to manage.</p>}
      </section>
    </div>
  );
}
