

"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import styles from "./room-requests.module.css";

const initialForm = {
  buildingId: "",
  requestedRoomId: "",
  requestDate: "",
  startTime: "",
  endTime: "",
  participants: "1",
  purpose: "",
};

const DEMO_BUILDINGS = [
  {
    id: "demo-building-1",
    name: "Campus Building A",
    code: "BLD-A",
    rooms: [
      { id: "demo-room-1", name: "Lecture Room 01", code: "A101", capacity: 40 },
      { id: "demo-room-2", name: "Lecture Room 02", code: "A102", capacity: 60 },
      { id: "demo-room-3", name: "Computer Lab 01", code: "A103", capacity: 30 },
    ],
  },
  {
    id: "demo-building-2",
    name: "Campus Building B",
    code: "BLD-B",
    rooms: [
      { id: "demo-room-4", name: "Lecture Room 03", code: "B101", capacity: 50 },
      { id: "demo-room-5", name: "Meeting Room 01", code: "B102", capacity: 20 },
      { id: "demo-room-6", name: "Computer Lab 02", code: "B103", capacity: 35 },
    ],
  },
];

const DEMO_BUSY_SLOTS = [
  { room: "demo-room-1", weekday: 1, start: 9, end: 11, label: "Lecture" },
  { room: "demo-room-1", weekday: 2, start: 13, end: 15, label: "Lecture" },
  { room: "demo-room-1", weekday: 3, start: 10, end: 12, label: "Lecture" },
  { room: "demo-room-2", weekday: 1, start: 8, end: 10, label: "Lecture" },
  { room: "demo-room-3", weekday: 4, start: 13, end: 16, label: "Lecture" },
  { room: "demo-room-4", weekday: 2, start: 9, end: 12, label: "Lecture" },
];

const statusLabels = {
  PENDING: "Pending",
  PENDING_HOD: "Waiting for HOD",
  REJECTED_HOD: "Rejected by HOD",
  PENDING_REGISTRAR: "Waiting for Registrar",
  REJECTED_REGISTRAR: "Rejected by Registrar",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ALLOCATED: "Allocated",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function getStatusClass(status) {
  switch (status) {
    case "APPROVED":
    case "ALLOCATED":
    case "COMPLETED":
      return styles.success;

    case "REJECTED":
    case "REJECTED_HOD":
    case "REJECTED_REGISTRAR":
      return styles.rejected;

    case "CANCELLED":
      return styles.cancelled;

    default:
      return styles.pending;
  }
}

function getDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonday(date) {
  const result = new Date(date);
  const weekday = result.getDay();

  result.setDate(
    result.getDate() - (weekday === 0 ? 6 : weekday - 1)
  );

  result.setHours(0, 0, 0, 0);
  return result;
}

function formatHour(hour) {
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return `${displayHour}:00 ${suffix}`;
}

export default function RoomRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [usingDemoData, setUsingDemoData] = useState(false);

  const [form, setForm] = useState(initialForm);
  const [requestType, setRequestType] = useState("LECTURE");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Calendar state
  const [calendarBuilding, setCalendarBuilding] = useState("demo-building-1");
  const [calendarRoom, setCalendarRoom] = useState("demo-room-1");
  const [weekOffset, setWeekOffset] = useState(0);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showTypePicker, setShowTypePicker] = useState(false);

  // Prevent dashboard parameters from being processed twice
  const prefillProcessed = useRef(false);

  // ==========================================
  // LOAD REQUESTS AND BUILDINGS
  // ==========================================
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/lecturer/room-requests", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to load room requests.");
      }

      const realBuildings = data.buildings || [];

      setRequests(data.requests || []);

      setBuildings(
        realBuildings.length > 0
          ? realBuildings
          : DEMO_BUILDINGS
      );

      setUsingDemoData(realBuildings.length === 0);

      if (realBuildings.length > 0) {
        const firstBuilding = realBuildings[0];

        setCalendarBuilding(String(firstBuilding.id));

        setCalendarRoom(
          String(firstBuilding.rooms?.[0]?.id || "")
        );
      }
    } catch (err) {
      setBuildings(DEMO_BUILDINGS);
      setUsingDemoData(true);

      setError(
        err.message ||
        "Unable to load room requests. Showing demo rooms."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ==========================================
  // PREFILL FORM FROM LECTURE DASHBOARD
  // ==========================================
  useEffect(() => {
    // Wait until buildings and rooms have loaded
    if (loading || prefillProcessed.current) return;

    prefillProcessed.current = true;

    const params = new URLSearchParams(window.location.search);

    const type = params.get("type");
    const roomId = params.get("roomId");
    const date = params.get("date");

    // No dashboard parameters
    if (!type && !roomId && !date) return;

    // Validate request type
    const validTypes = ["LECTURE", "EVENT", "SPECIAL"];

    const selectedType = validTypes.includes(type)
      ? type
      : "LECTURE";

    // Validate date
    const validDate =
      /^\d{4}-\d{2}-\d{2}$/.test(date || "") &&
      !Number.isNaN(new Date(`${date}T00:00:00`).getTime()) &&
      new Date(`${date}T00:00:00`).toISOString().slice(0, 10) === date;

    // Find selected room and its building
    let matchedRoom = null;
    let matchedBuilding = null;

    if (roomId) {
      for (const building of buildings) {
        const room = (building.rooms || []).find(
          (item) => String(item.id) === String(roomId)
        );

        if (room) {
          matchedRoom = room;
          matchedBuilding = building;
          break;
        }
      }
    }

    // Set request type
    setRequestType(selectedType);

    // Set calendar building and room
    if (matchedBuilding && matchedRoom) {
      setCalendarBuilding(String(matchedBuilding.id));
      setCalendarRoom(String(matchedRoom.id));
    }

    // Prefill the request form
    setForm({
      ...initialForm,
      buildingId: matchedBuilding
        ? String(matchedBuilding.id)
        : "",
      requestedRoomId: matchedRoom
        ? String(matchedRoom.id)
        : "",
      requestDate: validDate ? date : "",
      startTime: "",
      endTime: "",
    });

    // Open the request form
    setShowForm(true);

    setError("");
    setSuccess("");

    // Remove query parameters after processing
    window.history.replaceState(
      {},
      "",
      window.location.pathname
    );

    // Scroll to the request form
    window.setTimeout(() => {
      document
        .getElementById("room-request-form")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);

  }, [loading, buildings]);

  // ==========================================
  // SELECTED BUILDING AND ROOMS
  // ==========================================
  const selectedBuilding = useMemo(
    () =>
      buildings.find(
        (building) =>
          String(building.id) === String(form.buildingId)
      ),
    [buildings, form.buildingId]
  );

  const availableRooms = selectedBuilding?.rooms || [];

  // ==========================================
  // CALENDAR DATES
  // ==========================================
  const calendarDays = useMemo(() => {
    const monday = getMonday(new Date());

    monday.setDate(monday.getDate() + weekOffset * 7);

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);

      date.setDate(monday.getDate() + index);

      return date;
    });
  }, [weekOffset]);

  const calendarRooms =
    buildings.find(
      (building) =>
        String(building.id) === String(calendarBuilding)
    )?.rooms || [];

  const calendarHours = Array.from(
    { length: 9 },
    (_, index) => index + 8
  );

  // ==========================================
  // REQUEST STATISTICS
  // ==========================================
  const stats = useMemo(
    () => ({
      total: requests.length,

      pending: requests.filter((item) =>
        [
          "PENDING",
          "PENDING_HOD",
          "PENDING_REGISTRAR",
        ].includes(item.status)
      ).length,

      approved: requests.filter((item) =>
        ["APPROVED", "ALLOCATED"].includes(item.status)
      ).length,

      rejected: requests.filter((item) =>
        [
          "REJECTED",
          "REJECTED_HOD",
          "REJECTED_REGISTRAR",
        ].includes(item.status)
      ).length,
    }),
    [requests]
  );

  // ==========================================
  // FORM FIELD CHANGES
  // ==========================================
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,

      ...(name === "buildingId"
        ? { requestedRoomId: "" }
        : {}),
    }));

    setError("");
    setSuccess("");
  }

  function resetForm() {
    setForm(initialForm);
    setShowForm(false);
  }

  // ==========================================
  // OPEN REQUEST FORM FROM CALENDAR SLOT
  // ==========================================
  function openRequestFromSlot(type) {
    if (!selectedSlot) return;

    setRequestType(type);

    setForm({
      ...initialForm,
      buildingId: String(calendarBuilding),
      requestedRoomId: String(calendarRoom),
      requestDate: selectedSlot.date,
      startTime: selectedSlot.startTime,
      endTime: selectedSlot.endTime,
    });

    setShowTypePicker(false);
    setShowForm(true);

    setError("");
    setSuccess("");

    window.setTimeout(() => {
      document
        .getElementById("room-request-form")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 0);
  }

  // ==========================================
  // SUBMIT ROOM REQUEST
  // ==========================================
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      usingDemoData ||
      String(form.buildingId).startsWith("demo-")
    ) {
      setError(
        "These are temporary demo buildings and rooms. Real room requests will be enabled when the Admin module adds actual buildings and rooms to the database."
      );

      return;
    }

    if (!form.buildingId) {
      setError("Please select a building.");
      return;
    }

    if (
      !form.requestDate ||
      !form.startTime ||
      !form.endTime
    ) {
      setError("Please complete the date and time fields.");
      return;
    }

    if (form.endTime <= form.startTime) {
      setError("End time must be later than start time.");
      return;
    }

    if (!form.purpose.trim()) {
      setError("Please enter the purpose of your request.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        "/api/lecturer/room-requests",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          credentials: "include",

          body: JSON.stringify({
            buildingId: form.buildingId,
            requestedRoomId:
              form.requestedRoomId || null,
            requestDate: form.requestDate,
            startTime: form.startTime,
            endTime: form.endTime,
            participants: Number(form.participants),
            purpose: form.purpose.trim(),
            requestType,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Unable to submit your request."
        );
      }

      setSuccess(
        "Your room request has been submitted successfully!"
      );

      setForm(initialForm);
      setShowForm(false);

      await loadData();
    } catch (err) {
      setError(
        err.message || "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // PAGE UI
  // ==========================================
  return (
    <main className={styles.page}>
      <div className={styles.container}>

        {/* Page Header */}
        <header className={styles.header}>
          <div>
            <Link
              href="/lecturer"
              className={styles.backLink}
            >
              ← Back to Lecturer Dashboard
            </Link>

            <p className={styles.eyebrow}>
              LECTURER SERVICES
            </p>

            <h1>Room Requests</h1>

            <p className={styles.subtitle}>
              Request campus rooms and keep track of your bookings.
            </p>
          </div>

          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => {
              setShowForm((current) => !current);
              setError("");
              setSuccess("");
            }}
          >
            {showForm ? "Close Form" : "+ New Request"}
          </button>
        </header>

        {/* Messages */}
        {error && (
          <div
            className={styles.errorMessage}
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className={styles.successMessage}
            role="status"
          >
            {success}
          </div>
        )}

        {/* Statistics */}
        <section className={styles.statsGrid}>
          <article className={styles.statCard}>
            <span className={styles.statLabel}>
              Total Requests
            </span>

            <strong>{stats.total}</strong>

            <span className={styles.statDescription}>
              All your requests
            </span>
          </article>

          <article className={styles.statCard}>
            <span className={styles.statLabel}>
              Pending
            </span>

            <strong>{stats.pending}</strong>

            <span className={styles.statDescription}>
              Awaiting review
            </span>
          </article>

          <article className={styles.statCard}>
            <span className={styles.statLabel}>
              Approved / Allocated
            </span>

            <strong>{stats.approved}</strong>

            <span className={styles.statDescription}>
              Accepted requests
            </span>
          </article>

          <article className={styles.statCard}>
            <span className={styles.statLabel}>
              Rejected
            </span>

            <strong>{stats.rejected}</strong>

            <span className={styles.statDescription}>
              Not approved
            </span>
          </article>
        </section>

        {/* Room Availability Calendar */}
        <section className={styles.calendarSection}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>
                ROOM AVAILABILITY
              </p>

              <h2>Campus Room Calendar</h2>

              <p>
                Choose an available one-hour slot to start a room request.
              </p>
            </div>

            {usingDemoData && (
              <span className={styles.demoBadge}>
                DEMO DATA
              </span>
            )}
          </div>

          {usingDemoData && (
            <p className={styles.demoNotice}>
              These buildings, rooms and lecture blocks are examples only.
              They are not live campus availability.
            </p>
          )}

          {/* Building and Room Filters */}
          <div className={styles.calendarFilters}>
            <div className={styles.field}>
              <label htmlFor="calendarBuilding">
                Campus Building
              </label>

              <select
                id="calendarBuilding"
                value={calendarBuilding}
                onChange={(event) => {
                  const nextId = event.target.value;

                  const nextBuilding = buildings.find(
                    (building) =>
                      String(building.id) === String(nextId)
                  );

                  setCalendarBuilding(nextId);

                  setCalendarRoom(
                    String(nextBuilding?.rooms?.[0]?.id || "")
                  );
                }}
              >
                {buildings.map((building) => (
                  <option
                    key={building.id}
                    value={building.id}
                  >
                    {building.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="calendarRoom">
                Room
              </label>

              <select
                id="calendarRoom"
                value={calendarRoom}
                onChange={(event) =>
                  setCalendarRoom(event.target.value)
                }
                disabled={calendarRooms.length === 0}
              >
                {calendarRooms.map((room) => (
                  <option
                    key={room.id}
                    value={room.id}
                  >
                    {room.name} ({room.code}) · Capacity{" "}
                    {room.capacity}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Calendar Navigation */}
          <div className={styles.calendarToolbar}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setWeekOffset(0)}
            >
              Today
            </button>

            <div className={styles.calendarWeekControls}>
              <button
                type="button"
                className={styles.calendarNav}
                aria-label="Previous week"
                onClick={() =>
                  setWeekOffset((value) => value - 1)
                }
              >
                ←
              </button>

              <button
                type="button"
                className={styles.calendarNav}
                aria-label="Next week"
                onClick={() =>
                  setWeekOffset((value) => value + 1)
                }
              >
                →
              </button>
            </div>

            <strong className={styles.calendarDateRange}>
              {calendarDays[0].toLocaleDateString(
                "en-GB",
                {
                  day: "numeric",
                  month: "short",
                }
              )}

              {" – "}

              {calendarDays[6].toLocaleDateString(
                "en-GB",
                {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                }
              )}
            </strong>
          </div>

          {/* Calendar Legend */}
          <div className={styles.calendarLegend}>
            <span>
              <i className={styles.availableDot} />
              Available
            </span>

            <span>
              <i className={styles.occupiedDot} />
              Lecture / occupied
            </span>

            <span>
              <i className={styles.blockedDot} />
              Blocked
            </span>
          </div>

          {/* Weekly Calendar */}
          <div className={styles.calendarScroll}>
            <div className={styles.calendarGrid}>
              <div className={styles.calendarCorner}>
                Time
              </div>

              {calendarDays.map((day) => (
                <div
                  className={styles.calendarDay}
                  key={getDateString(day)}
                >
                  <strong>
                    {day.toLocaleDateString(
                      "en-US",
                      { weekday: "short" }
                    )}
                  </strong>

                  <span>{day.getDate()}</span>
                </div>
              ))}

              {calendarHours.map((hour) => (
                <Fragment key={`hour-row-${hour}`}>
                  <div className={styles.calendarTime}>
                    {formatHour(hour)}
                  </div>

                  {calendarDays.map((day, dayIndex) => {
                    // Monday = 1, Sunday = 7
                    const weekday = dayIndex + 1;

                    const busy = DEMO_BUSY_SLOTS.find(
                      (slot) =>
                        slot.room === calendarRoom &&
                        slot.weekday === weekday &&
                        hour >= slot.start &&
                        hour < slot.end
                    );

                    return (
                      <button
                        key={`${getDateString(day)}-${hour}`}
                        type="button"
                        disabled={
                          Boolean(busy) ||
                          calendarRooms.length === 0
                        }
                        className={`${styles.calendarSlot} ${
                          busy
                            ? styles.occupiedSlot
                            : styles.availableSlot
                        }`}
                        onClick={() => {
                          setSelectedSlot({
                            date: getDateString(day),
                            startTime: `${String(hour).padStart(
                              2,
                              "0"
                            )}:00`,
                            endTime: `${String(hour + 1).padStart(
                              2,
                              "0"
                            )}:00`,
                          });

                          setShowTypePicker(true);
                        }}
                        title={
                          busy
                            ? busy.label
                            : "Request this time"
                        }
                      >
                        {busy ? busy.label : "Available"}
                      </button>
                    );
                  })}
                </Fragment>
              ))}
            </div>
          </div>

          <p className={styles.calendarNote}>
            Calendar hours: 8:00 AM–5:00 PM. This demo shows
            one-hour selection blocks; real availability will use
            the published timetable and confirmed room allocations.
          </p>
        </section>

        {/* New Room Request Form */}
        {showForm && (
          <section
            className={styles.formCard}
            id="room-request-form"
          >
            <div className={styles.sectionHeading}>
              <div>
                <p className={styles.eyebrow}>
                  NEW BOOKING
                </p>

                <h2>Create Room Request</h2>

                <p>
                  Enter the details of the room you need.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className={styles.requestForm}
            >
              <div className={styles.field}>
                <label htmlFor="requestType">
                  Request Type *
                </label>

                <select
                  id="requestType"
                  value={requestType}
                  onChange={(event) =>
                    setRequestType(event.target.value)
                  }
                  required
                >
                  <option value="LECTURE">
                    Lecturer
                  </option>

                  <option value="EVENT">
                    Event
                  </option>

                  <option value="SPECIAL">
                    Special
                  </option>
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="buildingId">
                  Building *
                </label>

                <select
                  id="buildingId"
                  name="buildingId"
                  value={form.buildingId}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    Select a building
                  </option>

                  {buildings.map((building) => (
                    <option
                      key={building.id}
                      value={building.id}
                    >
                      {building.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="requestedRoomId">
                  Preferred Room (Optional)
                </label>

                <select
                  id="requestedRoomId"
                  name="requestedRoomId"
                  value={form.requestedRoomId}
                  onChange={handleChange}
                  disabled={!form.buildingId}
                >
                  <option value="">
                    Let admin choose a suitable room
                  </option>

                  {availableRooms.map((room) => (
                    <option
                      key={room.id}
                      value={room.id}
                    >
                      {room.name} ({room.code}) - Capacity:{" "}
                      {room.capacity}
                    </option>
                  ))}
                </select>

                <small>
                  You can leave this blank if you do not have a
                  preferred room.
                </small>
              </div>

              <div className={styles.field}>
                <label htmlFor="requestDate">
                  Request Date *
                </label>

                <input
                  id="requestDate"
                  name="requestDate"
                  type="date"
                  value={form.requestDate}
                  onChange={handleChange}
                  min={getDateString(new Date())}
                  required
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.field}>
                  <label htmlFor="startTime">
                    Start Time *
                  </label>

                  <input
                    id="startTime"
                    name="startTime"
                    type="time"
                    min="08:00"
                    max="17:00"
                    value={form.startTime}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="endTime">
                    End Time *
                  </label>

                  <input
                    id="endTime"
                    name="endTime"
                    type="time"
                    min="08:00"
                    max="17:00"
                    value={form.endTime}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="participants">
                  Number of Participants *
                </label>

                <input
                  id="participants"
                  name="participants"
                  type="number"
                  min="1"
                  max="1000"
                  value={form.participants}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="purpose">
                  Purpose of Request *
                </label>

                <textarea
                  id="purpose"
                  name="purpose"
                  rows="4"
                  maxLength="2000"
                  placeholder="Explain why you need this room..."
                  value={form.purpose}
                  onChange={handleChange}
                  required
                />
              </div>

              {usingDemoData && (
                <p className={styles.demoNotice}>
                  Demo mode: request submission is disabled until
                  real buildings and rooms are added by the Admin
                  module.
                </p>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={resetForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={
                    submitting || usingDemoData
                  }
                >
                  {submitting
                    ? "Submitting..."
                    : "Submit Request"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* My Room Requests */}
        <section className={styles.requestsSection}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>
                REQUEST HISTORY
              </p>

              <h2>My Requests</h2>

              <p>
                View the status and allocation details of your requests.
              </p>
            </div>

            <button
              type="button"
              className={styles.refreshButton}
              onClick={loadData}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <div className={styles.emptyState}>
              Loading your room requests...
            </div>
          ) : requests.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>⌂</div>

              <h3>No room requests yet</h3>

              <p>
                You have not submitted any room requests.
                Create your first request to get started.
              </p>

              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => setShowForm(true)}
              >
                + Create First Request
              </button>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.requestTable}>
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Building / Room</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Participants</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map((request) => {
                    const allocation =
                      request.allocations?.[0];

                    return (
                      <tr key={request.id}>
                        <td>
                          <strong>#{request.id}</strong>
                        </td>

                        <td>
                          <strong>
                            {request.building?.name || "—"}
                          </strong>

                          <small>
                            {allocation?.room
                              ? `Allocated: ${allocation.room.name}`
                              : request.requestedRoom?.name ||
                                "No preferred room"}
                          </small>
                        </td>

                        <td>
                          {formatDate(request.requestDate)}
                        </td>

                        <td>
                          {formatTime(request.startTime)} -{" "}
                          {formatTime(request.endTime)}
                        </td>

                        <td>{request.participants}</td>

                        <td>
                          <span
                            className={`${styles.status} ${getStatusClass(
                              request.status
                            )}`}
                          >
                            {statusLabels[request.status] ||
                              request.status}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className={styles.detailsButton}
                            onClick={() =>
                              setSelectedRequest(request)
                            }
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Request Type Selection Modal */}
        {showTypePicker && selectedSlot && (
          <div
            className={styles.modalOverlay}
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget
              ) {
                setShowTypePicker(false);
              }
            }}
          >
            <section
              className={styles.modal}
              role="dialog"
              aria-modal="true"
            >
              <div className={styles.modalHeader}>
                <div>
                  <p className={styles.eyebrow}>
                    NEW ROOM REQUEST
                  </p>

                  <h2>Select Request Type</h2>
                </div>

                <button
                  type="button"
                  className={styles.closeButton}
                  onClick={() =>
                    setShowTypePicker(false)
                  }
                  aria-label="Close request type selection"
                >
                  ×
                </button>
              </div>

              <p>
                {selectedSlot.date} ·{" "}
                {selectedSlot.startTime} –{" "}
                {selectedSlot.endTime}
              </p>

              <p>
                Choose which type of request you want to create.
              </p>

              {[
                ["LECTURE", "Lecture Request"],
                ["EVENT", "Event Request"],
                ["SPECIAL", "Special Request"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={styles.typeOption}
                  onClick={() =>
                    openRequestFromSlot(value)
                  }
                >
                  {label} <span>→</span>
                </button>
              ))}
            </section>
          </div>
        )}

        {/* Request Details Modal */}
        {selectedRequest && (
          <div
            className={styles.modalOverlay}
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget
              ) {
                setSelectedRequest(null);
              }
            }}
          >
            <section
              className={styles.modal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="request-details-title"
            >
              <div className={styles.modalHeader}>
                <div>
                  <p className={styles.eyebrow}>
                    REQUEST DETAILS
                  </p>

                  <h2 id="request-details-title">
                    Request #{selectedRequest.id}
                  </h2>
                </div>

                <button
                  type="button"
                  className={styles.closeButton}
                  onClick={() =>
                    setSelectedRequest(null)
                  }
                  aria-label="Close details"
                >
                  ×
                </button>
              </div>

              <div className={styles.detailGrid}>
                <div>
                  <span>Building</span>
                  <strong>
                    {selectedRequest.building?.name || "—"}
                  </strong>
                </div>

                <div>
                  <span>Preferred Room</span>
                  <strong>
                    {selectedRequest.requestedRoom?.name ||
                      "No preference"}
                  </strong>
                </div>

                <div>
                  <span>Request Date</span>
                  <strong>
                    {formatDate(selectedRequest.requestDate)}
                  </strong>
                </div>

                <div>
                  <span>Participants</span>
                  <strong>
                    {selectedRequest.participants}
                  </strong>
                </div>

                <div>
                  <span>Start Time</span>
                  <strong>
                    {formatTime(selectedRequest.startTime)}
                  </strong>
                </div>

                <div>
                  <span>End Time</span>
                  <strong>
                    {formatTime(selectedRequest.endTime)}
                  </strong>
                </div>
              </div>

              <div className={styles.purposeBox}>
                <span>Purpose</span>
                <p>{selectedRequest.purpose}</p>
              </div>

              {selectedRequest.allocations?.length > 0 && (
                <div className={styles.allocationBox}>
                  <h3>Room Allocation</h3>

                  {selectedRequest.allocations.map(
                    (allocation) => (
                      <div key={allocation.id}>
                        <strong>
                          {allocation.room?.name}
                        </strong>

                        <p>
                          {formatDate(allocation.allocationDate)} ·{" "}
                          {formatTime(allocation.startTime)} -{" "}
                          {formatTime(allocation.endTime)}
                        </p>

                        {allocation.notes && (
                          <p>{allocation.notes}</p>
                        )}
                      </div>
                    )
                  )}
                </div>
              )}

              {selectedRequest.reviewNote && (
                <div className={styles.reviewBox}>
                  <h3>Admin Review Note</h3>
                  <p>{selectedRequest.reviewNote}</p>
                </div>
              )}

              <div className={styles.historyBox}>
                <h3>Request History</h3>

                {selectedRequest.history?.length ? (
                  selectedRequest.history.map((item) => (
                    <div
                      className={styles.historyItem}
                      key={item.id}
                    >
                      <span
                        className={`${styles.status} ${getStatusClass(
                          item.newStatus
                        )}`}
                      >
                        {statusLabels[item.newStatus] ||
                          item.newStatus}
                      </span>

                      <div>
                        <strong>
                          {item.oldStatus
                            ? `${
                                statusLabels[item.oldStatus] ||
                                item.oldStatus
                              } → `
                            : "Request created → "}

                          {statusLabels[item.newStatus] ||
                            item.newStatus}
                        </strong>

                        {item.note && <p>{item.note}</p>}

                        <small>
                          {formatDate(item.createdAt)}
                        </small>
                      </div>
                    </div>
                  ))
                ) : (
                  <p>No history available.</p>
                )}
              </div>
            </section>
          </div>
        )}

      </div>
    </main>
  );
}
