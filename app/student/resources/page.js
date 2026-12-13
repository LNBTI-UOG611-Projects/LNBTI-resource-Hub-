
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QrScanner from "../../registrar/_components/qr-scanner.js";
import styles from "./resources.module.css";

const CATEGORIES = [
  "All Resources",
  "Electronics",
  "Audio Visual",
  "Computer Equipment",
  "Other",
];

function getCategory(name = "") {
  const value = name.toLowerCase();

  if (/laptop|computer|keyboard|mouse|monitor|tablet/.test(value)) {
    return "Computer Equipment";
  }

  if (/projector|speaker|microphone|camera|display/.test(value)) {
    return "Audio Visual";
  }

  if (/cable|adapter|charger|electronic/.test(value)) {
    return "Electronics";
  }

  return "Other";
}

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="M3 8v9l9 5 9-5V8M12 13v9" /></>,
    back: <><path d="m15 18-6-6 6-6" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2" /></>,
    filter: <><path d="M4 7h16M7 12h10M10 17h4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
  };

  return <svg {...common} aria-hidden="true">{paths[name]}</svg>;
}

export default function StudentResourcesPage() {
  const [equipment, setEquipment] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Resources");
  const [availability, setAvailability] = useState("all");
  const [selected, setSelected] = useState(null);

  // Borrowing form states
  const [quantity, setQuantity] = useState(1);
  const [borrowFrom, setBorrowFrom] = useState("");
  const [borrowDue, setBorrowDue] = useState("");
  const [purpose, setPurpose] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  // Equipment return QR scanner states
  const [scanningReturn, setScanningReturn] = useState(false);
  const [returnTag, setReturnTag] = useState("");
  const [returnSubmitting, setReturnSubmitting] = useState(false);
  const [returnError, setReturnError] = useState("");
  const [returnNotice, setReturnNotice] = useState("");

  // Handle scanned equipment QR code
  const handleReturnScan = useCallback((value) => {
    const tag = typeof value === "string" ? value.trim() : "";

    if (!tag) return;

    setReturnTag(tag);
    setScanningReturn(false);
    setReturnError("");
    setReturnNotice("");
  }, []);

  // Submit equipment return request
  const submitReturnRequest = async (event) => {
    event.preventDefault();

    const tag = returnTag.trim();

    if (!tag) {
      setReturnError("Please scan or enter an equipment asset tag.");
      return;
    }

    setReturnSubmitting(true);
    setReturnError("");
    setReturnNotice("");

    try {
      const response = await fetch("/api/student/resource-return", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ tag }),
      });

      const data = await response.json();

      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to submit your return request."
        );
      }

      setReturnNotice(data.message);
      setReturnTag("");
      setScanningReturn(false);

      // Refresh equipment and requests after submitting.
      await loadResources({ silent: true });
    } catch (err) {
      setReturnError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setReturnSubmitting(false);
    }
  };

  // Load real equipment and student requests.
  // Silent refresh updates the data without showing the loading screen.
  const loadResources = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError("");
    }

    try {
      const response = await fetch("/api/equipment", {
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Unable to load resources.");
      }

      setEquipment(data.equipment || []);
      setRequests(data.requests || []);

      if (silent) {
        setError("");
      }
    } catch (err) {
      if (!silent) {
        setError(err.message || "Something went wrong.");
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  // Initial load and automatic inventory refresh.
  useEffect(() => {
    loadResources();

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadResources({ silent: true });
      }
    }, 15000);

    // Refresh immediately when the Student returns to this browser tab.
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadResources({ silent: true });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [loadResources]);

  // Submit borrowing request to backend
  const submitBorrowRequest = async (event) => {
    event.preventDefault();

    if (!selected) return;

    setFormError("");
    setNotice("");

    const requestedQuantity = Number(quantity);

    if (
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity < 1 ||
      requestedQuantity > 20
    ) {
      setFormError("Enter a quantity between 1 and 20.");
      return;
    }

    if (requestedQuantity > selected.available) {
      setFormError(
        `Only ${selected.available} units are currently available.`
      );
      return;
    }

    if (!borrowFrom || !borrowDue || !purpose.trim()) {
      setFormError("Please complete all fields.");
      return;
    }

    const startDate = new Date(`${borrowFrom}:00+05:30`);
    const endDate = new Date(`${borrowDue}:00+05:30`);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      setFormError("Please enter valid borrowing dates.");
      return;
    }

    if (endDate <= startDate) {
      setFormError(
        "Return date and time must be after the borrowing start."
      );
      return;
    }

    if (startDate <= new Date()) {
      setFormError("Borrowing start must be in the future.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/equipment", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: selected.name,
          quantity: requestedQuantity,
          from: borrowFrom,
          due: borrowDue,
          purpose: purpose.trim(),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to submit borrowing request."
        );
      }

      setSelected(null);
      setQuantity(1);
      setBorrowFrom("");
      setBorrowDue("");
      setPurpose("");
      setNotice("Your borrowing request has been submitted successfully.");

      await loadResources();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  // Search and filter equipment
  const filteredEquipment = useMemo(() => {
    return equipment.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === "All Resources" ||
        getCategory(item.name) === category;

      const matchesAvailability =
        availability === "all" ||
        (availability === "available" && item.available > 0) ||
        (availability === "unavailable" && item.available === 0);

      return matchesSearch && matchesCategory && matchesAvailability;
    });
  }, [equipment, search, category, availability]);

  const totalResources = equipment.reduce(
    (sum, item) => sum + item.total,
    0
  );

  const availableResources = equipment.reduce(
    (sum, item) => sum + item.available,
    0
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link href="/student" className={styles.backLink}>
            <Icon name="back" size={17} />
            Back to Dashboard
          </Link>

          <span className={styles.eyebrow}>STUDENT WORKSPACE</span>
          <h1>Resource Browsing</h1>
          <p>
            Explore campus equipment and find the resources you need.
          </p>
        </div>

        <button
          className={styles.refreshButton}
          onClick={() => loadResources()}
          disabled={loading}
        >
          <Icon name="refresh" size={17} />
          Refresh
        </button>
      </header>

      {/* Success notification */}
      {notice && (
        <div className={styles.successNotice}>
          <Icon name="check" size={18} />
          {notice}
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}

      {/* Dashboard statistics */}
      <section className={styles.stats}>
        <article className={styles.statCard}>
          <span>Total Equipment</span>
          <strong>{totalResources}</strong>
          <small>Registered resource units</small>
        </article>

        <article className={styles.statCard}>
          <span>Available Units</span>
          <strong>{availableResources}</strong>
          <small>Currently available</small>
        </article>

        <article className={styles.statCard}>
          <span>Resource Types</span>
          <strong>{equipment.length}</strong>
          <small>Different equipment groups</small>
        </article>

        <article className={styles.statCard}>
          <span>My Requests</span>
          <strong>{requests.length}</strong>
          <small>Recent borrowing requests</small>
        </article>
      </section>

      {/* Student equipment return QR scanner */}
      <section className={styles.returnSection}>
        <div className={styles.returnHeading}>
          <div>
            <span className={styles.eyebrow}>EQUIPMENT RETURN</span>
            <h2>Return Borrowed Equipment</h2>
            <p>
              Scan the QR sticker attached to your borrowed equipment
              to request a return.
            </p>
          </div>

          <div className={styles.returnIcon}>↩</div>
        </div>

        {returnNotice && (
          <div className={styles.returnSuccess} role="status">
            <Icon name="check" size={18} />
            <span>{returnNotice}</span>
          </div>
        )}

        {returnError && (
          <p className={styles.returnError} role="alert">
            {returnError}
          </p>
        )}

        <div className={styles.returnScanner}>
          {scanningReturn ? (
            <>
              <p className={styles.scannerInstruction}>
                Position the equipment QR sticker inside the camera view.
              </p>

              <QrScanner onScan={handleReturnScan} />

              <button
                type="button"
                className={styles.returnSecondary}
                onClick={() => setScanningReturn(false)}
              >
                Stop Camera
              </button>
            </>
          ) : (
            <button
              type="button"
              className={styles.returnPrimary}
              onClick={() => {
                setReturnError("");
                setReturnNotice("");
                setScanningReturn(true);
              }}
              disabled={returnSubmitting}
            >
              Scan Equipment QR
            </button>
          )}
        </div>

        <div className={styles.returnDivider}>
          <span>OR ENTER ASSET TAG MANUALLY</span>
        </div>

        <form
          className={styles.returnForm}
          onSubmit={submitReturnRequest}
        >
          <label htmlFor="returnAssetTag">
            Equipment Asset Tag
          </label>

          <input
            id="returnAssetTag"
            type="text"
            placeholder="Example: LAP-001"
            value={returnTag}
            onChange={(event) => {
              setReturnTag(event.target.value);
              setReturnError("");
              setReturnNotice("");
            }}
            maxLength={100}
            disabled={returnSubmitting}
          />

          {returnTag && (
            <p className={styles.scannedTag}>
              Scanned equipment: <strong>{returnTag}</strong>
            </p>
          )}

          <button
            type="submit"
            className={styles.returnPrimary}
            disabled={returnSubmitting || !returnTag.trim()}
          >
            {returnSubmitting
              ? "Submitting Return Request..."
              : "Submit Return Request"}
          </button>
        </form>

        <div className={styles.returnInformation}>
          <Icon name="clock" size={18} />
          <p>
            Your equipment will remain borrowed until the Registrar
            physically receives it and confirms the return.
          </p>
        </div>
      </section>

      {/* Resource catalog */}
      <section className={styles.catalog}>
        <div className={styles.catalogHeading}>
          <div>
            <span className={styles.eyebrow}>RESOURCE CATALOG</span>
            <h2>Explore Resources</h2>
            <p>Search and filter the available campus equipment.</p>
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.searchBox}>
            <Icon name="search" size={19} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search resources..."
              aria-label="Search resources"
            />
          </div>

          <select
            value={availability}
            onChange={(event) => setAvailability(event.target.value)}
            aria-label="Filter availability"
            className={styles.select}
          >
            <option value="all">All availability</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>

        <div className={styles.categories}>
          {CATEGORIES.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={
                category === item
                  ? styles.activeCategory
                  : styles.categoryButton
              }
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <div className={styles.message}>
            <div className={styles.spinner} />
            <p>Loading campus resources...</p>
          </div>
        ) : error ? (
          <div className={styles.message}>
            <p className={styles.error}>{error}</p>
            <button onClick={() => loadResources()}>Try Again</button>
          </div>
        ) : filteredEquipment.length === 0 ? (
          <div className={styles.message}>
            <Icon name="box" size={35} />
            <h3>No resources found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <div className={styles.resourceGrid}>
            {filteredEquipment.map((item) => (
              <article className={styles.resourceCard} key={item.name}>
                <div className={styles.resourceImage}>
                  {item.photo ? (
                    <img src={item.photo} alt={item.name} />
                  ) : (
                    <div className={styles.imageFallback}>
                      <Icon name="box" size={43} />
                    </div>
                  )}

                  <span
                    className={
                      item.available > 0
                        ? styles.availableBadge
                        : styles.unavailableBadge
                    }
                  >
                    {item.available > 0 ? "Available" : "Unavailable"}
                  </span>
                </div>

                <div className={styles.resourceContent}>
                  <span className={styles.resourceCategory}>
                    {getCategory(item.name)}
                  </span>

                  <h3>{item.name}</h3>

                  <div className={styles.availabilitySection}>
                    <div className={styles.availabilityHeader}>
                      <span>Available Equipment</span>
                      <strong>
                        {item.available} / {item.total}
                      </strong>
                    </div>

                    <div className={styles.progressTrack}>
                      <div
                        className={styles.progressFill}
                        style={{
                          width: `${
                            item.total > 0
                              ? (item.available / item.total) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    <span className={styles.availabilityPercent}>
                      {item.total > 0
                        ? Math.round(
                            (item.available / item.total) * 100
                          )
                        : 0}
                      % available
                    </span>
                  </div>

                  <button
                    className={styles.detailsButton}
                    onClick={() => {
                      setSelected(item);
                      setQuantity(1);
                      setBorrowFrom("");
                      setBorrowDue("");
                      setPurpose("");
                      setFormError("");
                    }}
                  >
                    View Details
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Student borrowing history */}
      <section className={styles.requestSection}>
        <div>
          <span className={styles.eyebrow}>BORROWING HISTORY</span>
          <h2>My Resource Requests</h2>
          <p>Track your recent resource borrowing requests.</p>
        </div>

        {requests.length === 0 ? (
          <p className={styles.emptyRequests}>
            You haven't submitted any resource requests yet.
          </p>
        ) : (
          <div className={styles.requestList}>
            {requests.map((request) => (
              <article className={styles.requestRow} key={request.id}>
                <div>
                  <strong>{request.name}</strong>
                  <span>Quantity: {request.quantity}</span>
                  <small>
                    Requested: {request.from} · Due: {request.due}
                  </small>
                  {request.note && <small>{request.note}</small>}
                </div>

                <span className={styles.requestStatus}>
                  {request.status.replaceAll("_", " ")}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Resource borrowing form modal */}
      {selected && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !submitting
            ) {
              setSelected(null);
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="resourceTitle"
          >
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => !submitting && setSelected(null)}
              aria-label="Close borrowing form"
              disabled={submitting}
            >
              ×
            </button>

            <span className={styles.eyebrow}>RESOURCE BORROWING</span>

            <h2 id="resourceTitle">{selected.name}</h2>

            {selected.photo && (
              <img
                className={styles.modalImage}
                src={selected.photo}
                alt={selected.name}
              />
            )}

            <div className={styles.modalStats}>
              <div>
                <span>Total units</span>
                <strong>{selected.total}</strong>
              </div>

              <div>
                <span>Available units</span>
                <strong>{selected.available}</strong>
              </div>
            </div>

            <p className={styles.modalInfo}>
              {selected.available > 0
                ? "Complete the form below to request this equipment."
                : "There are currently no available units for this resource."}
            </p>

            <form
              className={styles.borrowForm}
              onSubmit={submitBorrowRequest}
            >
              <div className={styles.formField}>
                <label htmlFor="borrowQuantity">Quantity</label>

                <input
                  id="borrowQuantity"
                  type="number"
                  min="1"
                  max={Math.min(selected.available, 20)}
                  value={quantity}
                  onChange={(event) =>
                    setQuantity(event.target.value)
                  }
                  required
                  disabled={selected.available === 0}
                />

                <small>
                  Maximum available: {selected.available}
                </small>
              </div>

              <div className={styles.formField}>
                <label htmlFor="borrowFrom">
                  Borrowing Start Date &amp; Time
                </label>

                <input
                  id="borrowFrom"
                  type="datetime-local"
                  value={borrowFrom}
                  onChange={(event) =>
                    setBorrowFrom(event.target.value)
                  }
                  required
                  disabled={selected.available === 0}
                />
              </div>

              <div className={styles.formField}>
                <label htmlFor="borrowDue">
                  Expected Return Date &amp; Time
                </label>

                <input
                  id="borrowDue"
                  type="datetime-local"
                  min={borrowFrom || undefined}
                  value={borrowDue}
                  onChange={(event) =>
                    setBorrowDue(event.target.value)
                  }
                  required
                  disabled={selected.available === 0}
                />
              </div>

              <div className={styles.formField}>
                <label htmlFor="borrowPurpose">
                  Purpose of Borrowing
                </label>

                <textarea
                  id="borrowPurpose"
                  rows="4"
                  maxLength="500"
                  placeholder="Explain why you need this equipment..."
                  value={purpose}
                  onChange={(event) =>
                    setPurpose(event.target.value)
                  }
                  required
                  disabled={selected.available === 0}
                />
              </div>

              {formError && (
                <p className={styles.formError}>
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className={styles.detailsButton}
                disabled={submitting || selected.available === 0}
              >
                {submitting
                  ? "Submitting Request..."
                  : "Submit Borrowing Request"}
              </button>

              <button
                type="button"
                className={styles.cancelBorrowButton}
                onClick={() => setSelected(null)}
                disabled={submitting}
              >
                Cancel
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
