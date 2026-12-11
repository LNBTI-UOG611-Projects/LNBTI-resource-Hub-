"use client";
import { useState } from "react";
import LabelsPanel from "../_components/labels-panel.js";
import ScanPanel from "../_components/scan-panel.js";
import { Notice, PageHeader } from "../_components/ui.js";
import { api, useApi } from "../_components/useApi.js";
import styles from "../features.module.css";

function Requests({ onScan }) {
  const { data, error, reload } = useApi("equipment");
  const [actionError, setActionError] = useState();
  const [busyId, setBusyId] = useState();

  async function decide(id, action) {
    const needsReason = action === "reject" || action === "cancel";
    const note = needsReason ? window.prompt(`Reason to ${action}?`)?.trim() : undefined;
    if (needsReason && !note) return;
    setBusyId(id);
    setActionError(undefined);
    try {
      await api(`equipment/${id}`, { action, note });
      reload();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <>
      <Notice error={error ?? actionError} loading={!data && !error} />
      <div className={styles.card}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Items</th><th>Requested by</th><th>Purpose</th><th>From</th><th>Due</th><th>Status</th><th />
              </tr>
            </thead>
            <tbody>
              {data?.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.items}</strong></td>
                  <td>{r.requester}</td>
                  <td>{r.purpose}</td>
                  <td>{r.from}</td>
                  <td>{r.due}</td>
                  <td><span className={styles.badge}>{r.status}</span></td>
                  <td>
                    {r.status === "APPROVED" && (
                      <div className={styles.buttons}>
                        <button type="button" className={styles.primary} disabled={busyId === r.id} onClick={() => decide(r.id, "handover")}>Hand over</button>
                        <button type="button" className={styles.secondary} disabled={busyId === r.id} onClick={() => decide(r.id, "cancel")}>Cancel</button>
                      </div>
                    )}
                    {r.status === "BORROWED" && <button type="button" className={styles.secondary} onClick={onScan}>Scan return</button>}
                    {r.status === "PENDING" && (
                      <div className={styles.buttons}>
                        <button type="button" className={styles.primary} disabled={busyId === r.id} onClick={() => decide(r.id, "approve")}>Approve</button>
                        <button type="button" className={styles.secondary} disabled={busyId === r.id} onClick={() => decide(r.id, "reject")}>Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Notice empty={data?.length === 0 ? "No equipment requests yet." : undefined} />
      </div>
    </>
  );
}

const TABS = [
  ["requests", "Booking requests"],
  ["scan", "Scan return"],
  ["labels", "QR labels and stock"],
];

export default function EquipmentBookingsPage() {
  const [tab, setTab] = useState("requests");

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Resources" title="Equipment bookings" text="Decide requests, hand items over, scan returns and print QR labels." />
      <div className={styles.buttons}>
        {TABS.map(([key, label]) => (
          <button type="button" key={key} aria-pressed={tab === key} className={tab === key ? styles.primary : styles.secondary} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      {tab === "requests" && <Requests onScan={() => setTab("scan")} />}
      {tab === "scan" && <ScanPanel />}
      {tab === "labels" && <LabelsPanel />}
    </div>
  );
}
