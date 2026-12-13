"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import styles from "../equipment/equipment.module.css";

const LABELS = {
  PENDING_HOD: "WITH HOD",
  PENDING: "WITH HOD",
  PENDING_REGISTRAR: "WITH REGISTRAR",
  APPROVED: "WITH REGISTRAR",
  REJECTED_HOD: "REJECTED BY HOD",
  REJECTED_REGISTRAR: "REJECTED BY REGISTRAR",
};

async function call(body) {
  const response = await fetch("/api/rooms", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

export default function RoomRequestPage() {
  const [data, setData] = useState();
  const [error, setError] = useState();
  const [message, setMessage] = useState();
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    call().then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError(undefined);
    setMessage(undefined);
    try {
      await call({ ...values, participants: Number(values.participants) });
      form.reset();
      setMessage(values.type === "SPECIAL" ? "Your request was sent to the Registrar." : "Your request was sent to the HOD.");
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <header>
        <Link href="/dashboard" className={styles.back}>← Back to dashboard</Link>
        <p className={styles.eyebrow}>LNBTI CAMPUSFLOW</p>
        <h1>Request a room</h1>
        <p className={styles.muted}>The HOD reviews your request, then the Registrar allocates a room.</p>
      </header>

      <form className={styles.roomForm} onSubmit={submit}>
        <label>Building
          <select name="buildingId" required defaultValue="">
            <option value="" disabled>{data?.buildings.length === 0 ? "No buildings added yet" : "Select a building"}</option>
            {data?.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label>Request type
          <select name="type" defaultValue="normal">
            <option value="normal">Normal booking (goes to the HOD)</option>
            <option value="EVENT">Event (goes to the HOD)</option>
            <option value="SPECIAL">Special room (goes to the Registrar)</option>
          </select>
        </label>
        <label>Date<input name="date" type="date" required /></label>
        <label>Start time<input name="start" type="time" required /></label>
        <label>End time<input name="end" type="time" required /></label>
        <label>Number of people<input name="participants" type="number" min="1" max="1000" required /></label>
        <label>Purpose<textarea name="purpose" rows="3" maxLength="500" required /></label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {message && <p role="status" className={styles.success}>{message}</p>}
        <button type="submit" className={styles.primary} disabled={busy}>Send request</button>
      </form>

      {data?.requests.length > 0 && (
        <section className={styles.card}>
          <h2>My room requests</h2>
          <ul>
            {data.requests.map((r) => (
              <li key={r.id}>
                <span>
                  <strong>{r.purpose}</strong>
                  <br />
                  <span className={styles.muted}>
                    {r.date}, {r.startTime}–{r.endTime}{r.roomCode ? ` · Room ${r.roomCode}` : ""}{r.reviewNote ? ` · ${r.reviewNote}` : ""}
                  </span>
                </span>
                <span className={styles.badge}>{LABELS[r.status] ?? r.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
