"use client";
import { useCallback, useEffect, useState } from "react";
import styles from "../../registrar/features.module.css";
import { Notice, PageHeader } from "../../registrar/_components/ui.js";

async function send(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

const FILES = ".pdf,.png,.jpg,.jpeg,.xlsx,.csv";

function TimetableForm({ item, onDone }) {
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(undefined);
    try {
      await send(item ? `/api/hod/timetables/${item.id}` : "/api/hod/timetables", { method: "POST", body: new FormData(form) });
      form.reset();
      onDone();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label>
        Title
        <input className={styles.input} name="title" required maxLength={150} defaultValue={item?.title} placeholder="e.g. Class timetable" />
      </label>
      <label>
        Year
        <select className={styles.input} name="year" required defaultValue={item?.year ?? ""}>
          <option value="" disabled>Select year</option>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>Year {n}</option>)}
        </select>
      </label>
      <label>
        Semester
        <select className={styles.input} name="semester" required defaultValue={item?.semester ?? ""}>
          <option value="" disabled>Select semester</option>
          {[1, 2].map((n) => <option key={n} value={n}>Semester {n}</option>)}
        </select>
      </label>
      <label>
        Batch
        <input className={styles.input} name="batch" required maxLength={50} defaultValue={item?.batch ?? ""} placeholder="e.g. Batch 12" />
      </label>
      <label>
        {item ? "New file (leave empty to keep the old one)" : "File (PDF, picture, Excel or CSV, up to 4 MB)"}
        <input name="file" type="file" accept={FILES} required={!item} />
      </label>
      <Notice error={error} />
      <div className={styles.buttons}>
        <button type="submit" className={styles.primary} disabled={busy}>{item ? "Save changes" : "Upload timetable"}</button>
      </div>
    </form>
  );
}

function TimetableCard({ item, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState();

  async function remove() {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setError(undefined);
    try {
      await send(`/api/hod/timetables/${item.id}`, { method: "DELETE" });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <article className={styles.card}>
      <h3>{item.title}</h3>
      <p className={styles.muted}>{item.year ? `Year ${item.year} · Semester ${item.semester} · ${item.batch}` : "No year set. Click Edit."}</p>
      <p className={styles.muted}>{item.filename} · updated {item.updated}</p>
      <div className={styles.buttons}>
        <a className={styles.secondary} style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={`/api/timetables/${item.id}`} target="_blank" rel="noreferrer">View</a>
        <button type="button" className={styles.secondary} onClick={() => setEditing(!editing)}>{editing ? "Close" : "Edit"}</button>
        <button type="button" className={styles.secondary} onClick={remove}>Delete</button>
      </div>
      <Notice error={error} />
      {editing && <TimetableForm item={item} onDone={() => { setEditing(false); onChanged(); }} />}
    </article>
  );
}

export default function HodTimetablesPage() {
  const [items, setItems] = useState();
  const [error, setError] = useState();
  const load = useCallback(() => {
    send("/api/timetables").then(setItems).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Timetables" title="Manage timetables" text="Upload, change or delete timetables. Students and lecturers can view them." />
      <section className={styles.card}>
        <h2>Upload a timetable</h2>
        <TimetableForm onDone={load} />
      </section>
      <Notice error={error} loading={!items && !error} empty={items?.length === 0 ? "No timetables yet." : undefined} />
      <div className={styles.stack}>
        {items?.map((item) => <TimetableCard key={item.id} item={item} onChanged={load} />)}
      </div>
    </div>
  );
}
