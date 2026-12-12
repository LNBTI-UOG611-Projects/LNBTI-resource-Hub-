"use client";
import { useEffect, useState } from "react";
import styles from "../../registrar/features.module.css";
import { PageHeader } from "../../registrar/_components/ui.js";
import { DayView, RoomPicker, todayIndex } from "../../dashboard/timetables/viewer.js";
import sheet from "../../dashboard/timetables/viewer.module.css";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
let counter = 0;
const blank = (day) => ({ key: ++counter, day, start: "", end: "", subject: "", lecturer: "", batch: "" });

async function call(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

/** The sheet for one lecture room: choose a day, then type into the cells like Excel. */
function RoomSheet({ room, onSaved }) {
  const [saved, setSaved] = useState();
  const [rows, setRows] = useState();
  const [day, setDay] = useState(todayIndex() + 1);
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

  const touch = (update) => {
    setRows(update);
    setDirty(true);
    setMessage(undefined);
  };
  const change = (key, field, value) => touch((list) => list.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  const remove = (key) => touch((list) => list.filter((row) => row.key !== key));

  async function save() {
    setBusy(true);
    setError(undefined);
    setMessage(undefined);
    try {
      const body = rows.filter((r) => r.start || r.end || r.subject || r.lecturer || r.batch).map(({ key, ...r }) => ({ ...r, day: Number(r.day) }));
      const data = await call(`/api/hod/schedule/room?room=${room.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: body }) });
      await load();
      setMessage(`Saved. ${data.saved} lectures in ${room.name} for the whole week.`);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function clearDay() {
    if (window.confirm(`Delete ALL lectures on ${DAYS[day - 1]}? You still need to press Save.`)) {
      touch((list) => list.filter((row) => row.day !== String(day)));
    }
  }

  if (!rows) return <p className={sheet.muted}>{error ?? "Loading…"}</p>;
  const shown = rows.filter((row) => row.day === String(day));
  const count = (n) => rows.filter((row) => row.day === String(n) && (row.start || row.end || row.subject)).length;

  return (
    <>
      <div className={sheet.days} role="group" aria-label="Choose the day">
        {DAYS.map((name, index) => (
          <button type="button" key={name} aria-pressed={day === index + 1} className={`${sheet.day} ${day === index + 1 ? sheet.chosen : ""}`} onClick={() => setDay(index + 1)}>
            {name}<span className={sheet.dayCount}>({count(index + 1)})</span>
          </button>
        ))}
      </div>
      <h3 style={{ margin: "4px 0 10px" }}>Lectures on {DAYS[day - 1]}</h3>
      <div className={sheet.sheetWrap}>
        <table className={sheet.sheet}>
          <thead>
            <tr><th>#</th><th>Start</th><th>End</th><th>Subject</th><th>Lecturer</th><th>Batch</th><th /></tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr key={row.key}>
                <td className={sheet.num}>{index + 1}</td>
                <td><input aria-label={`Start, row ${index + 1}`} type="time" value={row.start} onChange={(e) => change(row.key, "start", e.target.value)} /></td>
                <td><input aria-label={`End, row ${index + 1}`} type="time" value={row.end} onChange={(e) => change(row.key, "end", e.target.value)} /></td>
                <td><input aria-label={`Subject, row ${index + 1}`} maxLength={150} value={row.subject} onChange={(e) => change(row.key, "subject", e.target.value)} /></td>
                <td><input aria-label={`Lecturer, row ${index + 1}`} maxLength={150} value={row.lecturer} onChange={(e) => change(row.key, "lecturer", e.target.value)} /></td>
                <td><input aria-label={`Batch, row ${index + 1}`} maxLength={100} value={row.batch} onChange={(e) => change(row.key, "batch", e.target.value)} /></td>
                <td className={sheet.cut}><button type="button" className={sheet.remove} aria-label={`Delete row ${index + 1}`} onClick={() => remove(row.key)}>✕</button></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={7} style={{ padding: 14 }} className={sheet.muted}>No lectures on {DAYS[day - 1]}. Click “Add row”.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className={sheet.bar}>
        <button type="button" className={styles.secondary} onClick={() => touch((list) => [...list, blank(String(day))])}>+ Add row</button>
        <button type="button" className={styles.primary} disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save timetable"}</button>
        <button type="button" className={styles.secondary} disabled={busy || !dirty} onClick={() => load().catch((e) => setError(e.message))}>Undo changes</button>
        <button type="button" className={styles.secondary} disabled={busy || shown.length === 0} onClick={clearDay}>Delete all on {DAYS[day - 1]}</button>
        {dirty && <span className={sheet.pending}>Not saved yet</span>}
      </div>
      {error && <p role="alert" className={sheet.fail}>{error}</p>}
      {message && <p role="status" className={sheet.ok}>{message}</p>}

      <h3 style={{ marginTop: 28 }}>Free slots on {DAYS[day - 1]} (saved timetable)</h3>
      {saved && <DayView slots={saved} day={day} />}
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
      <PageHeader eyebrow="Timetables" title="Lecture room timetables" text="Choose a campus and a lecture room. Then click a day to create, change, delete and view its lectures." />
      <RoomPicker version={version} onRoom={setRoom} />
      {room && (
        <section className={styles.card}>
          <h2>{room.campus}: {room.name}</h2>
          <p className={styles.muted}>Click a day to see its lectures. Change a cell, delete a row, or add a row, then press “Save timetable”.</p>
          <RoomSheet key={`${room.id}-${reload}`} room={room} onSaved={bump} />
        </section>
      )}
      <ExcelCard onUploaded={() => { bump(); setReload((v) => v + 1); }} />
    </div>
  );
}
