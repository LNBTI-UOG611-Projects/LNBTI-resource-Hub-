"use client";
import { BarElement, CategoryScale, Chart, LinearScale, Tooltip } from "chart.js";
import Link from "next/link";
import { Bar } from "react-chartjs-2";
import { Notice, PageHeader } from "../_components/ui.js";
import { useApi } from "../_components/useApi.js";
import styles from "../features.module.css";

Chart.register(BarElement, CategoryScale, LinearScale, Tooltip);

const LABELS = {
  PENDING: "With HOD",
  APPROVED: "With Registrar",
  ALLOCATED: "Allocated",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

function BarChart({ title, points, color }) {
  return (
    <article className={styles.card}>
      <h2>{title}</h2>
      <div className={styles.chart}>
        <Bar
          aria-label={`${title}: ${points.map((p) => `${p.label} ${p.value}`).join(", ")}`}
          data={{
            labels: points.map((p) => LABELS[p.label] ?? p.label),
            datasets: [{ data: points.map((p) => p.value), backgroundColor: color, borderRadius: 5, maxBarThickness: 40 }],
          }}
          options={{
            maintainAspectRatio: false,
            scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } },
          }}
        />
      </div>
    </article>
  );
}

export default function RegistrarDashboardPage() {
  const { data, error } = useApi("dashboard");

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Welcome back" title="Registrar dashboard" text="Allocate rooms and keep campus bookings moving." />
      <Notice error={error} loading={!data && !error} />
      {data && (
        <>
          <section className={styles.stats} aria-label="Dashboard overview">
            {[
              ["Awaiting allocation", data.stats.awaiting],
              ["Waiting for HOD", data.stats.withHod],
              ["Bookings today", data.stats.today],
              ["Equipment to review", data.stats.equipment],
            ].map(([label, value]) => (
              <article className={styles.card} key={label}>
                <p className={styles.muted}>{label}</p>
                <strong className={styles.statValue}>{value}</strong>
              </article>
            ))}
          </section>

          <section className={`${styles.card} ${styles.row}`}>
            <div>
              <h2>Equipment QR</h2>
              <p className={styles.muted}>Scan an item to confirm it has been returned, or print QR labels.</p>
            </div>
            <div className={styles.buttons}>
              <Link className={`${styles.primary} ${styles.action}`} href="/registrar/scan">Scan return</Link>
              <Link className={`${styles.secondary} ${styles.action}`} href="/registrar/labels">QR labels</Link>
            </div>
          </section>

          <section className={styles.twoColumns}>
            <BarChart title="Room requests by status" points={data.byStatus} color="#4b2179" />
            <BarChart title="Allocations by room" points={data.byRoom} color="#e95d57" />
          </section>

          <section className={styles.card}>
            <h2>Upcoming allocations</h2>
            <Notice empty={data.upcoming.length === 0 ? "No upcoming bookings yet." : undefined} />
            <div className={styles.stack}>
              {data.upcoming.map((r) => (
                <div className={styles.row} key={r.id}>
                  <strong>{r.roomCode} · {r.purpose}</strong>
                  <span className={styles.muted}>{r.date}, {r.startTime}–{r.endTime}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
