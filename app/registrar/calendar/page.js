"use client";
import dayGridPlugin from "@fullcalendar/daygrid";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { useCallback, useState } from "react";
import { Notice, PageHeader } from "../_components/ui.js";
import { api } from "../_components/useApi.js";
import styles from "../features.module.css";

export default function RoomCalendarPage() {
  const [error, setError] = useState();

  const loadEvents = useCallback((range, success, failure) => {
    api(`calendar?start=${encodeURIComponent(range.startStr)}&end=${encodeURIComponent(range.endStr)}`)
      .then((events) => {
        setError(undefined);
        success(events);
      })
      .catch((e) => {
        setError(e.message);
        failure(e);
      });
  }, []);

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Schedule" title="Room calendar" text="Confirmed room allocations." />
      <Notice error={error} />
      <div className={`${styles.card} ${styles.calendar}`}>
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin]}
          initialView="timeGridWeek"
          headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay" }}
          slotMinTime="07:00:00"
          slotMaxTime="21:00:00"
          allDaySlot={false}
          height="auto"
          eventDisplay="block"
          events={loadEvents}
        />
      </div>
    </div>
  );
}
