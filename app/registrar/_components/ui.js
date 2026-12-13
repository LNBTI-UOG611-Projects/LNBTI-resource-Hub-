import styles from "../features.module.css";

export function PageHeader({ eyebrow, title, text }) {
  return (
    <header className={styles.pageHeader}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1>{title}</h1>
      <p className={styles.muted}>{text}</p>
    </header>
  );
}

export function Notice({ error, loading, empty }) {
  if (error) return <p role="alert" className={styles.error}>{error}</p>;
  if (loading) return <p className={styles.muted}>Loading…</p>;
  if (empty) return <p className={styles.muted}>{empty}</p>;
  return null;
}
