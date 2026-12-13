import Link from "next/link";
import { prisma } from "../lib/prisma.js";
import IssueReportForm from "./issue-report-form.js";
import styles from "./issue-report.module.css";

export default async function IssueReportPage({ roleLabel }) {
  const [buildings, rooms] = await Promise.all([
    prisma.building.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.room.findMany({
      where: { building: { isActive: true } },
      orderBy: [{ building: { name: "asc" } }, { name: "asc" }],
      select: { id: true, buildingId: true, name: true, code: true },
    }),
  ]);

  const buildingOptions = buildings.map((building) => ({ id: building.id.toString(), name: building.name }));
  const roomOptions = rooms.map((room) => ({
    id: room.id.toString(),
    buildingId: room.buildingId.toString(),
    label: `${room.name} (${room.code})`,
  }));

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{roleLabel} workspace</p>
          <h1>Report a facility issue</h1>
          <p>Describe the problem and where it happened. The Facility team will review your report.</p>
        </div>
        <Link className={styles.backLink} href={roleLabel === "Student" ? "/student" : "/lecturer"}>Back to dashboard</Link>
      </header>
      <IssueReportForm buildings={buildingOptions} rooms={roomOptions} />
    </main>
  );
}