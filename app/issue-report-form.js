"use client";

import { useState } from "react";
import styles from "./issue-report.module.css";

export default function IssueReportForm({ buildings, rooms }) {
  const [buildingId, setBuildingId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const availableRooms = rooms.filter((room) => room.buildingId === buildingId);

  async function submitReport(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const formData = new FormData(form);
      const response = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.get("title"),
          description: formData.get("description"),
          buildingId: formData.get("buildingId"),
          roomId: formData.get("roomId"),
          priority: formData.get("priority"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Issue report could not be submitted.");
      form.reset();
      setBuildingId("");
      setMessage(`Issue ${result.issue.id} was submitted. Status: ${result.issue.status.toLowerCase().replaceAll("_", " ")}.`);
    } catch (submitError) {
      setError(true);
      setMessage(submitError.message || "Issue report could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submitReport}>
      <label className={styles.field}>
        Issue title
        <input name="title" required maxLength={200} placeholder="For example: Projector is not displaying" disabled={busy} />
      </label>
      <label className={styles.field}>
        Description
        <textarea name="description" required maxLength={5000} rows={5} placeholder="Describe what happened and any details that may help the Facilities team." disabled={busy} />
      </label>
      <div className={styles.locationFields}>
        <label className={styles.field}>
          Building
          <select name="buildingId" required value={buildingId} onChange={(event) => setBuildingId(event.target.value)} disabled={busy}>
            <option value="">Select a building</option>
            {buildings.map((building) => <option key={building.id} value={building.id}>{building.name}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          Room <span className={styles.optional}>(optional)</span>
          <select name="roomId" disabled={busy || !buildingId}>
            <option value="">No specific room</option>
            {availableRooms.map((room) => <option key={room.id} value={room.id}>{room.label}</option>)}
          </select>
        </label>
      </div>
      <label className={styles.field}>
        Priority
        <select name="priority" defaultValue="MEDIUM" disabled={busy}>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="URGENT">Urgent</option>
        </select>
      </label>
      {message && <p className={error ? styles.error : styles.success} role={error ? "alert" : "status"}>{message}</p>}
      <button className={styles.submit} type="submit" disabled={busy || buildings.length === 0}>
        {busy ? "Submitting…" : "Submit issue"}
      </button>
      {buildings.length === 0 && <p className={styles.error} role="status">Issue reporting is unavailable because there are no active buildings.</p>}
    </form>
  );
}