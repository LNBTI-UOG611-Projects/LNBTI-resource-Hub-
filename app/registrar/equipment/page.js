"use client";
import { useState } from "react";
import { Notice, PageHeader } from "../_components/ui.js";
import { api, useApi } from "../_components/useApi.js";
import styles from "../features.module.css";

export default function EquipmentRequestsPage() {
  const { data, error, reload } = useApi("equipment");
  const [actionError, setActionError] = useState();
  const [busyId, setBusyId] = useState();

  async function decide(id, action) {
    const note = action === "reject" ? window.prompt("Reason for rejecting?")?.trim() : undefined;
    if (action === "reject" && !note) return;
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
    <div className={styles.page}>
      <PageHeader eyebrow="Resources" title="Equipment bookings" text="Review requests to borrow campus equipment." />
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
    </div>
  );
}
