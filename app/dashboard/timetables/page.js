"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "../equipment/equipment.module.css";

const YEARS = [1, 2, 3, 4];
const SEMESTERS = [1, 2];

export default function TimetablesPage() {
  const [items, setItems] = useState();
  const [error, setError] = useState();
  const [year, setYear] = useState(null);
  const [semester, setSemester] = useState(null);

  useEffect(() => {
    fetch("/api/timetables", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Request failed.");
        setItems(data);
      })
      .catch((e) => setError(e.message));
  }, []);

  const shown = items?.filter((item) => item.year === year && item.semester === semester) ?? [];
  const choice = (selected) => `${styles.choice} ${selected ? styles.chosen : ""}`;

  return (
    <main className={styles.page}>
      <header>
        <Link href="/dashboard" className={styles.back}>← Back to dashboard</Link>
        <p className={styles.eyebrow}>LNBTI CAMPUSFLOW</p>
        <h1>Timetables</h1>
      </header>
      {error && <p role="alert" className={styles.error}>{error}</p>}

      <h2>1. Select your year</h2>
      <div className={styles.choices}>
        {YEARS.map((n) => (
          <button type="button" key={n} aria-pressed={year === n} className={choice(year === n)} onClick={() => { setYear(n); setSemester(null); }}>
            Year {n}
          </button>
        ))}
      </div>

      {year && (
        <>
          <h2>2. Select the semester</h2>
          <div className={styles.choices}>
            {SEMESTERS.map((n) => (
              <button type="button" key={n} aria-pressed={semester === n} className={choice(semester === n)} onClick={() => setSemester(n)}>
                Semester {n}
              </button>
            ))}
          </div>
        </>
      )}

      {items && semester && (
        <section className={styles.card}>
          <h2>Year {year}, Semester {semester}</h2>
          {shown.length === 0 && <p className={styles.muted}>No timetable uploaded yet.</p>}
          <ul>
            {shown.map((item) => (
              <li key={item.id}>
                <span>
                  <strong>{item.batch}</strong> · {item.title}
                  <br />
                  <span className={styles.muted}>Updated {item.updated}</span>
                </span>
                <a href={`/api/timetables/${item.id}`} target="_blank" rel="noreferrer">View</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
