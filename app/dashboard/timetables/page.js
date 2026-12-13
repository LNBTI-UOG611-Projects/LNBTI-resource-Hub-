"use client";
import Link from "next/link";
import equipment from "../equipment/equipment.module.css";
import TimetableViewer from "./viewer.js";

export default function TimetablesPage() {
  return (
    <main className={equipment.page}>
      <header>
        <Link href="/dashboard" className={equipment.back}>← Back to dashboard</Link>
        <p className={equipment.eyebrow}>LNBTI CAMPUSFLOW</p>
        <h1>Lecture room timetables</h1>
        <p className={equipment.muted}>Choose a campus and a lecture room to see its daily timetable and free slots.</p>
      </header>
      <TimetableViewer />
    </main>
  );
}
