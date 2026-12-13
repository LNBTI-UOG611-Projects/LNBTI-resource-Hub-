"use client";
import { useState } from "react";
import styles from "../features.module.css";
import { statusLabel, WITH_REGISTRAR } from "./status.js";
import { Notice } from "./ui.js";
import { api, useApi } from "./useApi.js";

function RoomPicker({ requestId, value, onChange }) {
  const { data, error } = useApi(`requests/${requestId}/rooms`);
  return (
    <label>
      Free rooms for this time
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{error ?? (data?.length === 0 ? "No suitable room is free" : "Select a room")}</option>
        {data?.map((room) => (
          <option key={room.id} value={room.id}>
            {room.code} · {room.name} (seats {room.capacity}){room.requested ? " - requested" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function RequestCard({ request, onDone }) {
  const [open, setOpen] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState();

  const awaiting = WITH_REGISTRAR.includes(request.status);
  const allocated = request.status === "ALLOCATED";

  async function send(action) {
    setBusy(true);
    setError(undefined);
    try {
      await api(`requests/${request.id}`, { action, roomId, note });
      setOpen(false);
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
        <div className={styles.buttons}>
          {request.roomCode && <span className={styles.badge}>{request.roomCode}</span>}
          {(awaiting || allocated) && (
            <button type="button" className={open ? styles.secondary : styles.primary} onClick={() => setOpen(!open)}>
              {open ? "Close" : awaiting ? "Review" : "Change booking"}
            </button>
          )}
          {!awaiting && !allocated && <span className={styles.badge}>{statusLabel(request.status)}</span>}
        </div>
      </div>

      {open && (
        <div className={styles.form}>
          <RoomPicker requestId={request.id} value={roomId} onChange={setRoomId} />
          <label>
            Reason (required to {awaiting ? "reject" : "cancel"})
            <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <Notice error={error} />
          <div className={styles.buttons}>
            <button type="button" className={styles.primary} disabled={busy || !roomId} onClick={() => send("allocate")}>
              {awaiting ? "Approve and allocate" : "Move to this room"}
            </button>
            <button type="button" className={styles.secondary} disabled={busy || !note.trim()} onClick={() => send(awaiting ? "reject" : "cancel")}>
              {awaiting ? "Reject" : "Cancel booking"}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
