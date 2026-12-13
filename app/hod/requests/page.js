"use client";
import { useState } from "react";
import styles from "../../registrar/features.module.css";
import { Notice, PageHeader } from "../../registrar/_components/ui.js";
import { useRequests } from "../_components/api.js";
import RequestList from "../_components/request-list.js";

const VIEWS = [
  ["pending", "Waiting"],
  ["forwarded", "With Registrar"],
  ["allocated", "Allocated"],
  ["closed", "Rejected / cancelled"],
];

export default function HodRequestsPage() {
  const [view, setView] = useState("pending");
  const { data, error, reload } = useRequests(view);

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Approvals" title="Room requests" text="Approve, reject or cancel room booking requests." />
      <div className={styles.buttons}>
        {VIEWS.map(([key, label]) => (
          <button type="button" key={key} aria-pressed={view === key} className={view === key ? styles.primary : styles.secondary} onClick={() => setView(key)}>
            {label}
          </button>
        ))}
      </div>
      <Notice error={error} loading={!data && !error} empty={data?.requests.length === 0 ? "Nothing here right now." : undefined} />
      {data && <RequestList requests={data.requests} onDone={reload} />}
    </div>
  );
}
