"use client";
import { Notice, PageHeader } from "../_components/ui.js";
import { useApi } from "../_components/useApi.js";
import styles from "../features.module.css";

export default function QrLabelsPage() {
  const { data, error } = useApi("labels");

  return (
    <div className={styles.page}>
      <PageHeader eyebrow="Inventory" title="QR labels" text="Print these and stick each one on its item." />
      <div className={styles.buttons}>
        <button type="button" className={styles.primary} disabled={!data?.length} onClick={() => window.print()}>Print labels</button>
      </div>
      <Notice error={error} loading={!data && !error} empty={data?.length === 0 ? "No equipment in the database yet." : undefined} />
      <div className={styles.labels}>
        {data?.map((item) => (
          <figure className={styles.label} key={item.tag}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image} alt={`QR code for ${item.tag}`} />
            <figcaption><strong>{item.name}</strong><br />{item.tag}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
