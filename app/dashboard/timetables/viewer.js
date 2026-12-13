"use client";
import { useEffect, useState } from "react";
import styles from "./viewer.module.css";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_START = 8 * 60; // free slots are shown between 08:00 and 18:00
const DAY_END = 18 * 60;

const minutes = (text) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3, 5));
const clock = (total) => `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
const length = (total) => `${total >= 60 ? `${Math.floor(total / 60)} h` : ""}${total % 60 ? ` ${total % 60} min` : ""}`.trim();

async function call(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

/** Lectures and the free gaps between them, in time order. */
function timeline(slots) {
  const items = [];
  let cursor = DAY_START;
  for (const slot of slots) {
    const start = minutes(slot.start);
    if (start > cursor) items.push({ free: true, from: cursor, to: start });
    items.push({ ...slot, from: start, to: minutes(slot.end) });
    cursor = Math.max(cursor, minutes(slot.end));
  }
  if (cursor < DAY_END) items.push({ free: true, from: cursor, to: DAY_END });
  return items;
}

export function todayIndex() {
  const colombo = new Date(Date.now() + 5.5 * 3600e3);
  return (colombo.getUTCDay() + 6) % 7; // Monday = 0
}

/** Day tabs, the free slots and the lectures of one room. */
export function DayView({ slots, day: fixedDay }) {
  const [chosen, setDay] = useState(todayIndex() + 1);
  const day = fixedDay ?? chosen;
  const items = timeline(slots.filter((slot) => slot.day === day));
  const freeText = items.filter((i) => i.free).map((i) => `${clock(i.from)}–${clock(i.to)}`).join(", ");

  return (
    <>
      {fixedDay === undefined && <div className={styles.days}>
        {DAYS.map((name, index) => (
          <button type="button" key={name} aria-pressed={day === index + 1} className={`${styles.day} ${day === index + 1 ? styles.chosen : ""}`} onClick={() => setDay(index + 1)}>
            {name}
          </button>
        ))}
      </div>}
      <div className={styles.panel}>
        <p className={styles.summary}>{freeText ? `Free on ${DAYS[day - 1]}: ${freeText}` : `Fully booked on ${DAYS[day - 1]}.`}</p>
        <ul className={styles.timeline}>
          {items.map((item) =>
            item.free ? (
              <li key={`free-${item.from}`} className={styles.free}>
                <span><span className={styles.time}>{clock(item.from)}–{clock(item.to)}</span> · Free ({length(item.to - item.from)})</span>
              </li>
            ) : (
              <li key={item.id} className={styles.lecture}>
                <span>
                  <span className={styles.time}>{item.start}–{item.end}</span> <span className={styles.subject}>{item.subject}</span>
                  <br />
                  <span className={styles.muted}>{[item.lecturer, item.batch].filter(Boolean).join(" · ") || "—"}</span>
                </span>
              </li>
            ),
          )}
        </ul>
      </div>
    </>
  );
}

/** Campus buttons, then lecture room buttons. Calls onRoom(room) when a room is chosen. */
export function RoomPicker({ version = 0, onRoom }) {
  const [campuses, setCampuses] = useState();
  const [campus, setCampus] = useState(null);
  const [room, setRoom] = useState(null);
  const [error, setError] = useState();

  useEffect(() => {
    call("/api/schedule").then((data) => setCampuses(data.campuses)).catch((e) => setError(e.message));
  }, [version]);

  const pick = (selected) => `${styles.choice} ${selected ? styles.chosen : ""}`;
  const chosenCampus = campuses?.find((c) => c.id === campus);

  return (
    <div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {campuses?.length === 0 && <p className={styles.muted}>No campuses or lecture rooms are set up yet.</p>}
      <div className={styles.block}>
        <h2 className={styles.heading}>1. Select the campus</h2>
        <div className={styles.choices}>
          {campuses?.map((c) => (
            <button type="button" key={c.id} aria-pressed={campus === c.id} className={pick(campus === c.id)} onClick={() => { setCampus(c.id); setRoom(null); onRoom(null); }}>
              {c.name}<small>{c.rooms.length} lecture rooms</small>
            </button>
          ))}
        </div>
      </div>
      {chosenCampus && (
        <div className={styles.block}>
          <h2 className={styles.heading}>2. Select the lecture room</h2>
          <div className={styles.choices}>
            {chosenCampus.rooms.map((r) => (
              <button type="button" key={r.id} aria-pressed={room?.id === r.id} className={pick(room?.id === r.id)} onClick={() => { setRoom(r); onRoom({ ...r, campus: chosenCampus.name }); }}>
                {r.name}<small>{r.lectures} lectures a week</small>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Student view: pick a campus and room, then see the daily timetable. */
export default function TimetableViewer() {
  const [room, setRoom] = useState(null);
  const [slots, setSlots] = useState();
  const [error, setError] = useState();

  useEffect(() => {
    setSlots(undefined);
    if (!room) return;
    call(`/api/schedule?room=${room.id}`).then((data) => setSlots(data.slots)).catch((e) => setError(e.message));
  }, [room]);

  return (
    <div>
      <RoomPicker onRoom={setRoom} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {room && (
        <div className={styles.block}>
          <h2 className={styles.heading}>3. {room.name}: timetable by day</h2>
          {slots ? <DayView slots={slots} /> : <p className={styles.muted}>Loading…</p>}
        </div>
      )}
    </div>
  );
}
