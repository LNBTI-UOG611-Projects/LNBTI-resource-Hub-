"use client";
import { useState } from "react";
import RequestCard from "../_components/request-card.js";
import { Notice, PageHeader } from "../_components/ui.js";
import { useApi } from "../_components/useApi.js";
import styles from "../features.module.css";

const VIEWS = [
  ["awaiting", "Awaiting allocation"],
  ["allocated", "Allocated"],
  ["closed", "Rejected / cancelled"],
];

export default function RoomRequestsPage() {
  const [view, setView] = useState("awaiting");
  const { data, error, reload } = useApi(`requests?view=${view}`);

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Approvals" title="Room requests" text="HOD-approved requests waiting for your decision." />
      <div className={styles.buttons}>
        {VIEWS.map(([key, label]) => (
          <button type="button" key={key} aria-pressed={view === key} className={view === key ? styles.primary : styles.secondary} onClick={() => setView(key)}>
            {label}
          </button>
        ))}
      </div>
      <Notice error={error} loading={!data && !error} empty={data?.length === 0 ? "Nothing here right now." : undefined} />
      <div className={styles.stack}>
        {data?.map((request) => <RequestCard key={request.id} request={request} onDone={reload} />)}
      </div>
    </div>
  );
}
