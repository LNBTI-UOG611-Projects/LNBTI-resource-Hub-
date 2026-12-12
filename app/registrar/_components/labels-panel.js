"use client";
import { useState } from "react";
import styles from "../features.module.css";
import { Notice } from "./ui.js";
import { api, useApi } from "./useApi.js";

/** Shrink a chosen photo to a small JPEG before sending it. */
async function toJpeg(file) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That file is not a photo the browser can read. Use JPG or PNG.");
  });
  const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff"; // transparent PNGs would otherwise turn black
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function AddEquipment({ onAdded }) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [file, setFile] = useState(null);
  const [error, setError] = useState();
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(undefined);
    try {
      const image = file ? await toJpeg(file) : undefined;
      await api("labels", { name, quantity: Number(quantity), image });
      form.reset();
      setName("");
      setQuantity(1);
      setFile(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      onAdded();
    }
  }

  return (
    <form className={`${styles.card} ${styles.stack} ${styles.noPrint}`} onSubmit={submit}>
      <h2>Add equipment</h2>
      <div className={styles.buttons}>
        <label className={styles.field}>
          Name
          <input className={styles.input} placeholder="e.g. HP Laptop" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={styles.field}>
          Quantity
          <input className={styles.input} type="number" min={1} max={50} required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </label>
        <label className={styles.field}>
          Photo
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] ?? null)} />
        </label>
      </div>
      <div className={styles.buttons}>
        <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Adding…" : "Add equipment"}</button>
      </div>
      <Notice error={error} />
    </form>
  );
}

function EquipmentCard({ group, onOpen, onChanged }) {
  const [error, setError] = useState();

  async function changePhoto(event) {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    setError(undefined);
    try {
      const response = await fetch("/api/equipment-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: group.name, image: await toJpeg(file) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Photo not saved.");
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      input.value = "";
    }
  }

  async function changeStock(body) {
    setError(undefined);
    try {
      await api("stock", { name: group.name, ...body });
    } catch (e) {
      setError(e.message);
    }
    onChanged();
  }

  function saveQuantity(event) {
    event.preventDefault();
    changeStock({ action: "quantity", quantity: Number(new FormData(event.currentTarget).get("quantity")) });
  }

  function remove() {
    if (window.confirm(`Remove ${group.name}?`)) changeStock({ action: "remove" });
  }

  const total = group.units.filter((u) => u.status !== "LOST").length;
  const available = group.units.filter((u) => u.status === "AVAILABLE").length;

  return (
    <article className={styles.equipmentCard}>
      <button type="button" className={styles.photoButton} onClick={onOpen} aria-label={`Show QR codes for ${group.name}`}>
        {group.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={group.photo} alt={group.name} />
        ) : (
          <span>No photo<br />Click for QR codes</span>
        )}
      </button>
      <h3>{group.name}</h3>
      <p className={styles.muted}>Quantity: {total} · Available: {available}</p>
      <form className={styles.buttons} onSubmit={saveQuantity}>
        <label className={styles.field}>
          Change quantity
          <input key={total} className={styles.input} name="quantity" type="number" min={1} max={200} required defaultValue={total} />
        </label>
        <button type="submit" className={styles.secondary}>Save</button>
        <button type="button" className={styles.secondary} onClick={remove}>Remove</button>
      </form>
      <label className={styles.photoLink}>
        {group.photo ? "Change photo" : "Add photo"}
        <input type="file" accept="image/*" onChange={changePhoto} />
      </label>
      <Notice error={error} />
    </article>
  );
}

export default function LabelsPanel() {
  const { data, error, reload } = useApi("labels");
  const [open, setOpen] = useState(null); // equipment name, or "" for all labels

  const groups = new Map();
  for (const unit of data ?? []) {
    const group = groups.get(unit.group) ?? { name: unit.group, photo: unit.photo, units: [] };
    group.units.push(unit);
    groups.set(unit.group, group);
  }
  const list = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
  const labels = open === null ? [] : (data ?? []).filter((unit) => !open || unit.group === open);

  if (open !== null) {
    return (
      <>
        <div className={`${styles.buttons} ${styles.noPrint}`}>
          <button type="button" className={styles.secondary} onClick={() => setOpen(null)}>← Back to equipment</button>
          <button type="button" className={styles.primary} onClick={() => window.print()}>Print labels</button>
        </div>
        <h2 className={styles.noPrint}>{open || "All equipment"} QR codes</h2>
        <div className={styles.labels}>
          {labels.map((item) => (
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

  return (
    <>
      <AddEquipment onAdded={reload} />
      <div className={styles.buttons}>
        <button type="button" className={styles.secondary} disabled={!data?.length} onClick={() => setOpen("")}>All QR labels</button>
      </div>
      <Notice error={error} loading={!data && !error} empty={data?.length === 0 ? "No equipment yet. Add some above." : undefined} />
      <div className={styles.equipmentGrid}>
        {list.map((group) => (
          <EquipmentCard key={group.name} group={group} onOpen={() => setOpen(group.name)} onChanged={reload} />
        ))}
      </div>
    </>
  );
}
