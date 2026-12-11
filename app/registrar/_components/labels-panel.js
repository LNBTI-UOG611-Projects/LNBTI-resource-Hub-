"use client";
import { useState } from "react";
import styles from "../features.module.css";
import { Notice } from "./ui.js";
import { api, useApi } from "./useApi.js";

function AddEquipment({ onAdded }) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await api("labels", { name, quantity: Number(quantity) });
      setName("");
      setQuantity(1);
      onAdded();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`${styles.card} ${styles.stack} ${styles.noPrint}`} onSubmit={submit}>
      <h2>Add equipment</h2>
      <div className={styles.buttons}>
        <input className={styles.input} aria-label="Equipment name" placeholder="Name, e.g. Projector" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <input className={styles.input} aria-label="How many" type="number" min={1} max={50} required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        <button type="submit" className={styles.primary} disabled={busy}>Add</button>
      </div>
      <Notice error={error} />
    </form>
  );
}

export default function LabelsPanel() {
  const { data, error, reload } = useApi("labels");

  return (
    <>
      <AddEquipment onAdded={reload} />
      <div className={`${styles.buttons} ${styles.noPrint}`}>
        <button type="button" className={styles.primary} disabled={!data?.length} onClick={() => window.print()}>Print labels</button>
      </div>
      <Notice error={error} loading={!data && !error} empty={data?.length === 0 ? "No equipment yet. Add some above." : undefined} />
      <div className={styles.labels}>
        {data?.map((item) => (
          <figure className={styles.label} key={item.tag}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image} alt={`QR code for ${item.tag}`} />
            <figcaption><strong>{item.name}</strong><br />{item.tag}<br />{item.status.toLowerCase()}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
