"use client";
import styles from "../../registrar/features.module.css";
import { Notice, PageHeader } from "../../registrar/_components/ui.js";
import { useRequests } from "../_components/api.js";
import RequestList from "../_components/request-list.js";

export default function HodDashboardPage() {
  const { data, error, reload } = useRequests("pending");

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Welcome back" title="HOD dashboard" text="Review room requests and forward approved ones to the Registrar." />
      <Notice error={error} loading={!data && !error} />
      {data && (
        <>
          <section className={styles.stats} aria-label="Overview">
            {[
              ["Waiting for you", data.counts.pending],
              ["With Registrar", data.counts.forwarded],
              ["Allocated", data.counts.allocated],
              ["Rejected / cancelled", data.counts.closed],
            ].map(([label, value]) => (
              <article className={styles.card} key={label}>
                <p className={styles.muted}>{label}</p>
                <strong className={styles.statValue}>{value}</strong>
              </article>
            ))}
          </section>
          <h2>Waiting for your decision</h2>
          <Notice empty={data.requests.length === 0 ? "Nothing is waiting." : undefined} />
          <RequestList requests={data.requests} onDone={reload} />
        </>
      )}
    </div>
  );
}
