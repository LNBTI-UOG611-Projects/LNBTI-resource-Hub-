
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import styles from "./issues.module.css";

const INITIAL_FORM = {
  title: "",
  description: "",
  buildingId: "",
  roomId: "",
  priority: "MEDIUM",
};

const PRIORITIES = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
];

const STATUS_LABELS = {
  OPEN: "Reported",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  REJECTED: "Rejected",
};

const STATUS_STEPS = [
  { value: "OPEN", label: "Reported" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
];

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusClass(status) {
  switch (status) {
    case "RESOLVED":
    case "CLOSED":
      return styles.statusSuccess;
    case "REJECTED":
      return styles.statusRejected;
    case "IN_PROGRESS":
      return styles.statusProgress;
    case "ASSIGNED":
      return styles.statusAssigned;
    default:
      return styles.statusOpen;
  }
}

function getPriorityClass(priority) {
  switch (priority) {
    case "URGENT":
      return styles.priorityUrgent;
    case "HIGH":
      return styles.priorityHigh;
    case "LOW":
      return styles.priorityLow;
    default:
      return styles.priorityMedium;
  }
}

function getProgressIndex(status) {
  if (status === "CLOSED" || status === "RESOLVED") return 3;
  if (status === "IN_PROGRESS") return 2;
  if (status === "ASSIGNED") return 1;
  return 0;
}

export default function StudentIssuesPage() {
  const [buildings, setBuildings] = useState([]);
  const [issues, setIssues] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [expandedIssue, setExpandedIssue] = useState(null);

  const loadIssues = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);

    try {
      const response = await fetch("/api/student/issues", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load your reports.");
      }

      setBuildings(data.buildings || []);
      setIssues(data.issues || []);
      setError("");
    } catch (err) {
      if (showLoader) {
        setError(err.message || "Unable to load reports.");
      }
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIssues();

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadIssues(false);
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadIssues(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [loadIssues]);

  const selectedBuilding = useMemo(
    () => buildings.find((building) => building.id === form.buildingId),
    [buildings, form.buildingId]
  );

  const stats = useMemo(
    () => ({
      total: issues.length,
      open: issues.filter((issue) =>
        ["OPEN", "ASSIGNED"].includes(issue.status)
      ).length,
      progress: issues.filter(
        (issue) => issue.status === "IN_PROGRESS"
      ).length,
      resolved: issues.filter((issue) =>
        ["RESOLVED", "CLOSED"].includes(issue.status)
      ).length,
    }),
    [issues]
  );

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
      ...(field === "buildingId" ? { roomId: "" } : {}),
    }));
  };

  const submitIssue = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.title.trim() || !form.description.trim() || !form.buildingId) {
      setError("Please complete the title, description and building fields.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/student/issues", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit your report.");
      }

      setSuccess("Your issue has been reported successfully.");
      setForm(INITIAL_FORM);
      setShowForm(false);
      await loadIssues(false);
    } catch (err) {
      setError(err.message || "Unable to submit your report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link href="/student" className={styles.backLink}>
            ← Back to Dashboard
          </Link>
          <p className={styles.eyebrow}>CAMPUS SUPPORT</p>
          <h1>Report Issues</h1>
          <p className={styles.subtitle}>
            Report campus problems and follow their repair progress.
          </p>
        </div>

        <button
          className={styles.primaryButton}
          onClick={() => {
            setShowForm((value) => !value);
            setError("");
            setSuccess("");
          }}
        >
          {showForm ? "Close Form" : "+ Report an Issue"}
        </button>
      </header>

      {error && <div className={styles.errorMessage}>{error}</div>}
      {success && <div className={styles.successMessage}>{success}</div>}

      <section className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span>Total Reports</span>
          <strong>{stats.total}</strong>
          <small>All your reports</small>
        </div>

        <div className={styles.statCard}>
          <span>Awaiting Action</span>
          <strong>{stats.open}</strong>
          <small>Reported or assigned</small>
        </div>

        <div className={styles.statCard}>
          <span>In Progress</span>
          <strong>{stats.progress}</strong>
          <small>Currently being repaired</small>
        </div>

        <div className={styles.statCard}>
          <span>Completed</span>
          <strong>{stats.resolved}</strong>
          <small>Resolved or closed</small>
        </div>
      </section>

      {showForm && (
        <section className={styles.formCard}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>NEW REPORT</p>
              <h2>Describe the issue</h2>
              <p>Provide enough information to help the maintenance team.</p>
            </div>
          </div>

          <form onSubmit={submitIssue} className={styles.form}>
            <label>
              Issue title *
              <input
                type="text"
                maxLength={200}
                placeholder="e.g. Broken classroom light"
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                required
              />
            </label>

            <div className={styles.formRow}>
              <label>
                Building *
                <select
                  value={form.buildingId}
                  onChange={(event) =>
                    updateForm("buildingId", event.target.value)
                  }
                  required
                >
                  <option value="">Select a building</option>
                  {buildings.map((building) => (
                    <option key={building.id} value={building.id}>
                      {building.name} ({building.code})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Room (optional)
                <select
                  value={form.roomId}
                  onChange={(event) => updateForm("roomId", event.target.value)}
                  disabled={!selectedBuilding}
                >
                  <option value="">Not room-specific</option>
                  {(selectedBuilding?.rooms || []).map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} ({room.code})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Priority *
              <select
                value={form.priority}
                onChange={(event) => updateForm("priority", event.target.value)}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Description *
              <textarea
                rows={5}
                maxLength={10000}
                placeholder="Explain what happened, where it happened and any other useful details..."
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                required
              />
              <small className={styles.characterCount}>
                {form.description.length}/10,000 characters
              </small>
            </label>

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => {
                  setShowForm(false);
                  setForm(INITIAL_FORM);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Issue"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.reportsSection}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>YOUR HISTORY</p>
            <h2>My Reported Issues</h2>
            <p>Follow the status and updates for each report.</p>
          </div>

          <button
            className={styles.refreshButton}
            onClick={() => loadIssues()}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className={styles.emptyState}>Loading your reports...</div>
        ) : issues.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>🔧</div>
            <h3>No issues reported yet</h3>
            <p>When you report a campus problem, it will appear here.</p>
            <button
              className={styles.primaryButton}
              onClick={() => setShowForm(true)}
            >
              Report Your First Issue
            </button>
          </div>
        ) : (
          <div className={styles.issueList}>
            {issues.map((issue) => {
              const progressIndex = getProgressIndex(issue.status);
              const expanded = expandedIssue === issue.id;

              return (
                <article className={styles.issueCard} key={issue.id}>
                  <div className={styles.issueTop}>
                    <div className={styles.issueTitleGroup}>
                      <span className={styles.issueNumber}>
                        ISSUE #{issue.id}
                      </span>
                      <h3>{issue.title}</h3>
                      <p>
                        {issue.building.name}
                        {issue.room ? ` · ${issue.room.name}` : ""}
                      </p>
                    </div>

                    <div className={styles.badges}>
                      <span className={`${styles.statusBadge} ${getStatusClass(issue.status)}`}>
                        {STATUS_LABELS[issue.status] || issue.status}
                      </span>
                      <span className={`${styles.priorityBadge} ${getPriorityClass(issue.priority)}`}>
                        {issue.priority}
                      </span>
                    </div>
                  </div>

                  <p className={styles.description}>{issue.description}</p>

                  <div className={styles.issueMeta}>
                    <span>Reported: {formatDate(issue.createdAt)}</span>
                    {issue.resolvedAt && (
                      <span>Resolved: {formatDate(issue.resolvedAt)}</span>
                    )}
                  </div>

                  {issue.status !== "REJECTED" && (
                    <div className={styles.progressTrack}>
                      {STATUS_STEPS.map((step, index) => (
                        <div
                          key={step.value}
                          className={`${styles.progressStep} ${
                            index <= progressIndex ? styles.progressActive : ""
                          }`}
                        >
                          <span className={styles.progressDot}>
                            {index < progressIndex ? "✓" : index + 1}
                          </span>
                          <small>{step.label}</small>
                        </div>
                      ))}
                    </div>
                  )}

                  {issue.status === "REJECTED" && (
                    <p className={styles.rejectedNote}>
                      This report was rejected. Check the updates below for details.
                    </p>
                  )}

                  <button
                    className={styles.detailsButton}
                    onClick={() =>
                      setExpandedIssue(expanded ? null : issue.id)
                    }
                  >
                    {expanded ? "Hide updates ↑" : `View updates (${issue.updates.length}) ↓`}
                  </button>

                  {expanded && (
                    <div className={styles.timeline}>
                      <div className={styles.timelineEntry}>
                        <span className={styles.timelineDot} />
                        <div>
                          <strong>Issue reported</strong>
                          <p>{formatDate(issue.createdAt)}</p>
                          <small>Your report was submitted.</small>
                        </div>
                      </div>

                      {issue.updates.map((update) => (
                        <div className={styles.timelineEntry} key={update.id}>
                          <span className={styles.timelineDot} />
                          <div>
                            <strong>
                              {update.status
                                ? STATUS_LABELS[update.status] || update.status
                                : "Progress update"}
                            </strong>
                            <p>
                              {update.author} · {formatDate(update.createdAt)}
                            </p>
                            <small>{update.comment}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
