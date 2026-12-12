
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock3,
  RefreshCw,
  Mail,
  Phone,
  ShieldCheck,
  AlertCircle,
  Search,
  X,
} from "lucide-react";

import styles from "./approvals.module.css";

function formatDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function ApprovalsClient() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [processingId, setProcessingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Filter applicants using name, email, ID or requested role.
  const filteredRequests = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) return requests;

    return requests.filter((request) => {
      const applicant = request.applicant || {};

      const searchableFields = [
        applicant.fullName,
        applicant.email,
        applicant.id,
        request.requestedRole,
      ];

      return searchableFields.some((field) =>
        String(field ?? "").toLowerCase().includes(query)
      );
    });
  }, [requests, searchTerm]);

  const fetchRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch("/api/auth/approvals", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load approval requests.");
      }

      setRequests(data.requests || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  async function handleDecision(requestId, decision) {
    if (processingId) return;

    if (decision === "reject") {
      const confirmed = window.confirm(
        "Are you sure you want to reject this registration request? The account will remain inactive."
      );

      if (!confirmed) return;
    }

    setProcessingId(requestId);
    setActionError("");

    try {
      const response = await fetch(
        `/api/auth/approvals/${encodeURIComponent(requestId)}/${decision}`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Unable to ${decision} request.`);
      }

      setRequests((current) =>
        current.filter((request) => request.id !== requestId)
      );
    } catch (err) {
      setActionError(err.message || "The operation could not be completed.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.breadcrumb}>
            Administration / Account Approvals
          </p>
          <h1>Account Approvals</h1>
          <p>
            Review new campus registrations and approve or reject access
            requests.
          </p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={() => fetchRequests(true)}
          disabled={loading || refreshing || Boolean(processingId)}
        >
          <RefreshCw
            size={15}
            className={refreshing ? styles.spinning : ""}
          />
          Refresh
        </button>
      </header>

      <section className={styles.summaryCard}>
        <div className={styles.summaryIcon}>
          <Clock3 size={21} />
        </div>

        <div>
          <span className={styles.summaryLabel}>Pending requests</span>
          <strong className={styles.summaryValue}>
            {loading ? "—" : requests.length}
          </strong>
          <p>Registrations awaiting System Manager review</p>
        </div>
      </section>

      {actionError && (
        <div className={styles.errorBanner} role="alert">
          <AlertCircle size={17} />
          {actionError}
        </div>
      )}

      <section className={styles.requestsSection}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Registration requests</h2>
            <p>Review applicant information before making a decision.</p>
          </div>

          {!loading && (
            <span className={styles.countBadge}>
              {requests.length} pending
            </span>
          )}
        </div>

        {!loading && !error && requests.length > 0 && (
          <div className={styles.searchRow}>
            <div className={styles.searchBox}>
              <Search size={18} className={styles.searchIcon} />

              <input
                type="search"
                className={styles.searchInput}
                placeholder="Search by name, email, ID or role..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                aria-label="Search registration requests"
              />

              {searchTerm && (
                <button
                  type="button"
                  className={styles.clearSearch}
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <span className={styles.searchResults}>
              Showing {filteredRequests.length} of {requests.length}
            </span>
          </div>
        )}

        {loading ? (
          <div className={styles.stateMessage}>
            <RefreshCw size={22} className={styles.spinning} />
            <p>Loading registration requests...</p>
          </div>
        ) : error ? (
          <div className={styles.stateMessage}>
            <AlertCircle size={25} />
            <strong>Unable to load requests</strong>
            <p>{error}</p>
            <button
              type="button"
              className={styles.retryButton}
              onClick={() => fetchRequests()}
            >
              Try again
            </button>
          </div>
        ) : requests.length === 0 ? (
          <div className={styles.stateMessage}>
            <CheckCircle2 size={32} />
            <strong>All caught up!</strong>
            <p>There are currently no pending registration requests.</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className={styles.stateMessage}>
            <Search size={28} />
            <strong>No matching applicants</strong>
            <p>
              No registration requests match "{searchTerm}".
            </p>
            <button
              type="button"
              className={styles.retryButton}
              onClick={() => setSearchTerm("")}
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className={styles.requestList}>
            {filteredRequests.map((request) => {
              const isProcessing = processingId === request.id;

              return (
                <article
                  className={styles.requestCard}
                  key={request.id}
                >
                  <div className={styles.requestTop}>
                    <div className={styles.applicant}>
                      <div className={styles.avatar}>
                        {request.applicant.fullName
                          .trim()
                          .charAt(0)
                          .toUpperCase() || "U"}
                      </div>

                      <div className={styles.applicantInfo}>
                        <h3>{request.applicant.fullName}</h3>
                        <span>
                          Applicant ID: #{request.applicant.id}
                        </span>
                      </div>
                    </div>

                    <span className={styles.pendingBadge}>
                      <span />
                      Pending review
                    </span>
                  </div>

                  <div className={styles.detailsGrid}>
                    <div className={styles.detail}>
                      <Mail size={15} />
                      <div>
                        <span>Email address</span>
                        <strong>{request.applicant.email}</strong>
                      </div>
                    </div>

                    <div className={styles.detail}>
                      <Phone size={15} />
                      <div>
                        <span>Phone number</span>
                        <strong>
                          {request.applicant.phone || "Not provided"}
                        </strong>
                      </div>
                    </div>

                    <div className={styles.detail}>
                      <ShieldCheck size={15} />
                      <div>
                        <span>Requested position</span>
                        <strong>{request.requestedRole}</strong>
                      </div>
                    </div>

                    <div className={styles.detail}>
                      <Clock3 size={15} />
                      <div>
                        <span>Registration date</span>
                        <strong>{formatDate(request.createdAt)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className={styles.requestFooter}>
                    <span className={styles.reviewNote}>
                      Review this applicant before granting system access.
                    </span>

                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.rejectButton}
                        onClick={() =>
                          handleDecision(request.id, "reject")
                        }
                        disabled={Boolean(processingId)}
                      >
                        <XCircle size={15} />
                        Reject
                      </button>

                      <button
                        type="button"
                        className={styles.approveButton}
                        onClick={() =>
                          handleDecision(request.id, "approve")
                        }
                        disabled={Boolean(processingId)}
                      >
                        <CheckCircle2 size={15} />
                        {isProcessing ? "Processing..." : "Approve"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
