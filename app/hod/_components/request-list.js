"use client";
import { useState } from "react";
import styles from "../../registrar/features.module.css";
import { Notice } from "../../registrar/_components/ui.js";
import { statusLabel, WITH_HOD, WITH_REGISTRAR } from "../../registrar/_components/status.js";
import { hodApi } from "./api.js";

function RequestCard({ request, onDone }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState();
  const pending = WITH_HOD.includes(request.status);
  const open = pending || WITH_REGISTRAR.includes(request.status);

  async function send(action) {
    setBusy(true);
    setError(undefined);
    try {
      await hodApi(`requests/${request.id}`, { action, note });
      onDone();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={styles.card}>
      <div className={styles.row}>
        <div>
          <h3>{request.purpose}</h3>
          <p className={styles.muted}>{request.requester} · {request.building} · {request.participants} people</p>
          <p className={styles.muted}>{request.date}, {request.startTime}–{request.endTime}</p>
          {request.reviewNote && <p className={styles.muted}>Note: {request.reviewNote}</p>}
        </div>
        <span className={styles.badge}>{statusLabel(request.status)}</span>
      </div>

      {open && (
        <div className={styles.form}>
          <label>
            Note or reason (required to reject or cancel)
            <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <Notice error={error} />
          <div className={styles.buttons}>
            {pending && (
              <>
                <button type="button" className={styles.primary} disabled={busy} onClick={() => send("approve")}>Approve and forward</button>
                <button type="button" className={styles.secondary} disabled={busy || !note.trim()} onClick={() => send("reject")}>Reject</button>
              </>
            )}
            <button type="button" className={styles.secondary} disabled={busy || !note.trim()} onClick={() => send("cancel")}>Cancel request</button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function RequestList({ requests, onDone }) {
  return (
    <div className={styles.stack}>
      {requests.map((request) => <RequestCard key={request.id} request={request} onDone={onDone} />)}
    </div>
  );
}
