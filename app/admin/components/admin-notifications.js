
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, UserPlus, Clock, ArrowRight, X } from "lucide-react";
import styles from "./admin-notifications.module.css";

export default function AdminNotifications() {
  const [requests, setRequests] = useState([]);
  const [count, setCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const dropdownRef = useRef(null);

  async function loadNotifications(showLoading = false) {
    if (showLoading) setLoading(true);

    try {
      const response = await fetch("/api/auth/approvals", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load notifications.");
      }

      const data = await response.json();

      setRequests(data.requests || []);
      setCount(data.pendingCount ?? data.requests?.length ?? 0);
      setError("");
    } catch (err) {
      setError("Notifications are temporarily unavailable.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications(true);

    const interval = setInterval(() => {
      loadNotifications();
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function formatTime(date) {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Colombo",
    }).format(new Date(date));
  }

  return (
    <div className={styles.wrapper} ref={dropdownRef}>
      <button
        type="button"
        className={styles.notification}
        aria-label={`Notifications, ${count} pending requests`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => {
          setIsOpen((previous) => !previous);
          if (!isOpen) loadNotifications(true);
        }}
      >
        <Bell size={18} strokeWidth={1.7} />

        {count > 0 && (
          <span className={styles.badge}>
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={styles.dropdown}>
          <div className={styles.heading}>
            <div>
              <h3>Notifications</h3>
              <p>
                {count} pending registration {count === 1 ? "request" : "requests"}
              </p>
            </div>

            <button
              type="button"
              className={styles.closeButton}
              onClick={() => setIsOpen(false)}
              aria-label="Close notifications"
            >
              <X size={17} />
            </button>
          </div>

          <div className={styles.list}>
            {loading && requests.length === 0 ? (
              <p className={styles.empty}>Loading notifications...</p>
            ) : error ? (
              <p className={styles.error}>{error}</p>
            ) : requests.length === 0 ? (
              <div className={styles.emptyState}>
                <Bell size={27} />
                <strong>You're all caught up!</strong>
                <p>No pending registration requests.</p>
              </div>
            ) : (
              requests.map((request) => (
                <Link
                  key={request.id}
                  href="/admin/approvals"
                  className={styles.notificationItem}
                  onClick={() => setIsOpen(false)}
                >
                  <div className={styles.icon}>
                    <UserPlus size={18} />
                  </div>

                  <div className={styles.details}>
                    <strong>New registration request</strong>
                    <span>{request.applicant.fullName}</span>
                    <span>{request.applicant.email}</span>
                    <small>
                      {request.requestedRole} · {formatTime(request.createdAt)}
                    </small>
                  </div>

                  <ArrowRight size={15} className={styles.arrow} />
                </Link>
              ))
            )}
          </div>

          <Link
            href="/admin/approvals"
            className={styles.footer}
            onClick={() => setIsOpen(false)}
          >
            View all approval requests
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
