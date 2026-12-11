"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./equipment.module.css";

async function call(body) {
  const response = await fetch("/api/equipment", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

export default function BorrowEquipmentPage() {
  const [data, setData] = useState();
  const [loadError, setLoadError] = useState();
  const [selected, setSelected] = useState();
  const [formError, setFormError] = useState();
  const [message, setMessage] = useState();
  const [busy, setBusy] = useState(false);
  const dialog = useRef(null);

  const load = useCallback(() => {
    call()
      .then((result) => {
        setData(result);
        setLoadError(undefined);
      })
      .catch((e) => setLoadError(e.message));
  }, []);

  // Refresh every 15 seconds so counts and decisions stay current.
  useEffect(() => {
    load();
    const timer = setInterval(load, 15_000);
    return () => clearInterval(timer);
  }, [load]);

  function open(item) {
    setSelected(item);
    setFormError(undefined);
    setMessage(undefined);
    dialog.current.showModal();
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setFormError(undefined);
    try {
      await call({
        name: selected.name,
        quantity: Number(values.get("quantity")),
        from: values.get("from"),
        due: values.get("due"),
        purpose: values.get("purpose"),
      });
      form.reset();
      dialog.current.close();
      setMessage(`Your request for ${selected.name} was sent to the Registrar.`);
      load();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <header>
        <Link href="/dashboard" className={styles.back}>← Back to dashboard</Link>
        <p className={styles.eyebrow}>LNBTI CAMPUSFLOW</p>
        <h1>Borrow equipment</h1>
        <p className={styles.muted}>Choose an item to send a booking request.</p>
      </header>

      {loadError && <p role="alert" className={styles.error}>{loadError}</p>}
      {message && <p role="status" className={styles.success}>{message}</p>}
      {!data && !loadError && <p className={styles.muted}>Loading…</p>}
      {data?.equipment.length === 0 && <p className={styles.muted}>No equipment has been added yet.</p>}

      <section className={styles.grid} aria-label="Equipment">
        {data?.equipment.map((item) => (
          <button type="button" key={item.name} className={styles.item} disabled={item.available === 0} onClick={() => open(item)}>
            {item.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className={styles.photo} src={item.photo} alt="" />
            ) : (
              <span className={styles.noPhoto}>No photo</span>
            )}
            <strong>{item.name}</strong>
            <span className={styles.count}>{item.available}</span>
            <span className={styles.muted}>available of {item.total}</span>
          </button>
        ))}
      </section>

      {data?.requests.length > 0 && (
        <section className={styles.card}>
          <h2>My requests</h2>
          <ul>
            {data.requests.map((r) => (
              <li key={r.id}>
                <span>
                  <strong>{r.quantity} × {r.name}</strong>
                  <br />
                  <span className={styles.muted}>{r.from} to {r.due}{r.note ? ` · ${r.note}` : ""}</span>
                </span>
                <span className={styles.badge}>{r.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="request-title">
        <form onSubmit={submit} key={selected?.name}>
          <h2 id="request-title">Request {selected?.name}</h2>
          <label>Quantity<input name="quantity" type="number" min="1" max={Math.min(selected?.available ?? 1, 20)} defaultValue="1" required /></label>
          <label>From<input name="from" type="datetime-local" required /></label>
          <label>Return by<input name="due" type="datetime-local" required /></label>
          <label>Purpose<textarea name="purpose" rows="3" maxLength="500" required /></label>
          {formError && <p role="alert" className={styles.error}>{formError}</p>}
          <div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={() => dialog.current.close()}>Close</button>
            <button type="submit" className={styles.primary} disabled={busy}>Send request</button>
          </div>
        </form>
      </dialog>
    </main>
  );
}
