"use client";
import { useCallback, useState } from "react";
import QrScanner from "../_components/qr-scanner.js";
import { Notice, PageHeader } from "../_components/ui.js";
import { api } from "../_components/useApi.js";
import styles from "../features.module.css";

export default function ScanReturnPage() {
  const [scanning, setScanning] = useState(false);
  const [typed, setTyped] = useState("");
  const [item, setItem] = useState();
  const [condition, setCondition] = useState("GOOD");
  const [error, setError] = useState();
  const [message, setMessage] = useState();
  const [busy, setBusy] = useState(false);

  const lookUp = useCallback(async (tag) => {
    setScanning(false);
    setError(undefined);
    setMessage(undefined);
    setItem(undefined);
    setCondition("GOOD");
    try {
      setItem(await api(`scan?tag=${encodeURIComponent(tag.trim())}`));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  async function confirmReturn() {
    setBusy(true);
    setError(undefined);
    try {
      await api("scan", { tag: item.tag, loanId: item.loan.id, condition });
      setMessage(`${item.name} (${item.tag}) is marked as received back.`);
      setItem(undefined);
      setTyped("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Returns" title="Scan return" text="Scan the QR code on the item, check it, then confirm you received it." />

      <section className={`${styles.card} ${styles.stack}`}>
        <div className={styles.buttons}>
          <button type="button" className={scanning ? styles.secondary : styles.primary} onClick={() => { setScanning(!scanning); setMessage(undefined); setError(undefined); }}>
            {scanning ? "Stop camera" : "Start camera"}
          </button>
        </div>
        {scanning && <QrScanner onScan={lookUp} />}
        <form className={styles.buttons} onSubmit={(e) => { e.preventDefault(); if (typed.trim()) lookUp(typed); }}>
          <input className={styles.input} aria-label="Asset tag" placeholder="Or type the asset tag" value={typed} maxLength={100} onChange={(e) => setTyped(e.target.value)} />
          <button type="submit" className={styles.secondary} disabled={!typed.trim()}>Find</button>
        </form>
        <Notice error={error} />
        {message && <p role="status" className={styles.success}>{message}</p>}
      </section>

      {item && (
        <section className={`${styles.card} ${styles.stack}`}>
          <h2>{item.name} · {item.tag}</h2>
          {item.loan ? (
            <>
              <p className={styles.muted}>Borrowed by {item.loan.borrower} ({item.loan.email})</p>
              <p className={styles.muted}>Handed over {item.loan.issued} · Due {item.loan.due}</p>
              {item.loan.overdue && <p className={styles.error}>This item is overdue.</p>}
              <label className={styles.buttons}>
                Condition
                <select className={styles.input} value={condition} onChange={(e) => setCondition(e.target.value)}>
                  <option value="NEW">New</option>
                  <option value="GOOD">Good</option>
                  <option value="FAIR">Fair</option>
                  <option value="DAMAGED">Damaged (send to maintenance)</option>
                </select>
              </label>
              <div className={styles.buttons}>
                <button type="button" className={styles.primary} disabled={busy} onClick={confirmReturn}>Confirm received</button>
              </div>
            </>
          ) : (
            <p className={styles.muted}>This item is not on loan. Current status: {item.status}.</p>
          )}
        </section>
      )}
    </div>
  );
}
