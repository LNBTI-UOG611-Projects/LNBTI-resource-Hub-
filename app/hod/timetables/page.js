"use client";
import { useEffect, useState } from "react";
import styles from "../../registrar/features.module.css";
import { PageHeader } from "../../registrar/_components/ui.js";
import { DayView, RoomPicker } from "../../dashboard/timetables/viewer.js";
import sheet from "../../dashboard/timetables/viewer.module.css";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
let counter = 0;
const blank = () => ({ key: ++counter, day: "", start: "", end: "", subject: "", lecturer: "", batch: "" });

async function call(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

/** The sheet for one lecture room: type into the cells like Excel. */
function RoomSheet({ room, onSaved }) {
  const [saved, setSaved] = useState();
  const [rows, setRows] = useState();
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState();
  const [message, setMessage] = useState();
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await call(`/api/schedule?room=${room.id}`);
    setSaved(data.slots);
    setRows(data.slots.map((s) => ({ key: ++counter, day: String(s.day), start: s.start, end: s.end, subject: s.subject, lecturer: s.lecturer ?? "", batch: s.batch ?? "" })));
    setDirty(false);
  }
  useEffect(() => {
    setRows(undefined);
    setError(undefined);
    setMessage(undefined);
    load().catch((e) => setError(e.message));
  }, [room.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (key, field, value) => {
    setRows((list) => list.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
    setDirty(true);
    setMessage(undefined);
  };
  const remove = (key) => {
    setRows((list) => list.filter((row) => row.key !== key));
    setDirty(true);
    setMessage(undefined);
  };

  async function save() {
    setBusy(true);
    setError(undefined);
    setMessage(undefined);
    try {
      const body = rows.filter((r) => Object.values({ ...r, key: "" }).some((v) => v !== "")).map(({ key, ...r }) => ({ ...r, day: Number(r.day) }));
      const data = await call(`/api/hod/schedule/room?room=${room.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: body }) });
      await load();
      setMessage(`Saved. ${data.saved} lectures in ${room.name}.`);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function clearAll() {
    if (window.confirm(`Delete ALL lectures of ${room.name}? You still need to press Save.`)) {
      setRows([]);
      setDirty(true);
    }
  }

  if (!rows) return <p className={sheet.muted}>{error ?? "Loading…"}</p>;

  return (
    <>
      <div className={sheet.sheetWrap}>
        <table className={sheet.sheet}>
          <thead>
            <tr><th>#</th><th>Day</th><th>Start</th><th>End</th><th>Subject</th><th>Lecturer</th><th>Batch</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.key}>
                <td className={sheet.num}>{index + 1}</td>
                <td>
                  <select aria-label={`Day, row ${index + 1}`} value={row.day} onChange={(e) => change(row.key, "day", e.target.value)}>
                    <option value="" />
                    {DAYS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
                  </select>
                </td>
                <td><input aria-label={`Start, row ${index + 1}`} type="time" value={row.start} onChange={(e) => change(row.key, "start", e.target.value)} /></td>
                <td><input aria-label={`End, row ${index + 1}`} type="time" value={row.end} onChange={(e) => change(row.key, "end", e.target.value)} /></td>
                <td><input aria-label={`Subject, row ${index + 1}`} maxLength={150} value={row.subject} onChange={(e) => change(row.key, "subject", e.target.value)} /></td>
                <td><input aria-label={`Lecturer, row ${index + 1}`} maxLength={150} value={row.lecturer} onChange={(e) => change(row.key, "lecturer", e.target.value)} /></td>
                <td><input aria-label={`Batch, row ${index + 1}`} maxLength={100} value={row.batch} onChange={(e) => change(row.key, "batch", e.target.value)} /></td>
                <td className={sheet.cut}><button type="button" className={sheet.remove} aria-label={`Delete row ${index + 1}`} onClick={() => remove(row.key)}>✕</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} style={{ padding: 14 }} className={sheet.muted}>No lectures yet. Click “Add row”.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className={sheet.bar}>
        <button type="button" className={styles.secondary} onClick={() => { setRows((list) => [...list, blank()]); setDirty(true); }}>+ Add row</button>
        <button type="button" className={styles.primary} disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save timetable"}</button>
        <button type="button" className={styles.secondary} disabled={busy || !dirty} onClick={() => load().catch((e) => setError(e.message))}>Undo changes</button>
        <button type="button" className={styles.secondary} disabled={busy || rows.length === 0} onClick={clearAll}>Delete all</button>
        {dirty && <span className={sheet.pending}>Not saved yet</span>}
      </div>
      {error && <p role="alert" className={sheet.fail}>{error}</p>}
      {message && <p role="status" className={sheet.ok}>{message}</p>}

      <h3 style={{ marginTop: 28 }}>Daily view and free slots</h3>
      {saved && <DayView slots={saved} />}
    </>
  );
}

function ExcelCard({ onUploaded }) {
  const [message, setMessage] = useState();
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);

  async function upload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(undefined);
    setMessage(undefined);
    try {
      const data = await call("/api/hod/schedule", { method: "POST", body: new FormData(form) });
      setMessage(`Saved ${data.saved} lectures for ${data.campuses.join(" and ")}. The old timetable of ${data.campuses.length === 1 ? "that campus was" : "those campuses was"} replaced.`);
      form.reset();
      onUploaded();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.card}>
      <h2>Excel file (optional)</h2>
      <p className={styles.muted}>To fill many rooms at once: download the Excel file, edit it, then upload it. It replaces the timetable of every campus in the file.</p>
      <div className={styles.buttons}>
        <a className={styles.secondary} style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href="/api/hod/schedule/file">Download Excel file</a>
      </div>
      <form className={styles.form} onSubmit={upload}>
        <label>
          Excel file (.xlsx, up to 2 MB)
          <input name="file" type="file" accept=".xlsx" required />
        </label>
        {error && <p role="alert" style={{ color: "#b42318", whiteSpace: "pre-line" }}>{error}</p>}
        {message && <p role="status" style={{ color: "#1c5b38" }}>{message}</p>}
        <div className={styles.buttons}>
          <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Uploading…" : "Upload Excel file"}</button>
        </div>
      </form>
    </section>
  );
}

export default function HodTimetablesPage() {
  const [room, setRoom] = useState(null);
  const [version, setVersion] = useState(0);
  const [reload, setReload] = useState(0);
  const bump = () => setVersion((v) => v + 1);

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Timetables" title="Lecture room timetables" text="Choose a campus and a lecture room. Create, change, delete and view its timetable in the sheet." />
      <RoomPicker version={version} onRoom={setRoom} />
      {room && (
        <section className={styles.card}>
          <h2>{room.campus}: {room.name}</h2>
          <p className={styles.muted}>Type in the cells like Excel. Press “Save timetable” when you finish.</p>
          <RoomSheet key={`${room.id}-${reload}`} room={room} onSaved={bump} />
        </section>
      )}
      <ExcelCard onUploaded={() => { bump(); setReload((v) => v + 1); }} />
    </div>
  );
}
