// Adds the HOD redirect and the "Request a room" link. Safe to run more than once.
import { readFileSync, writeFileSync } from "node:fs";

function edit(file, alreadyThere, find, replacement) {
  const code = readFileSync(file, "utf8");
  if (code.includes(alreadyThere)) return console.log(`OK (already done): ${file}`);
  if (!code.includes(find)) return console.log(`NOT CHANGED, send this line to Claude: ${file}`);
  writeFileSync(file, code.replace(find, () => replacement));
  console.log(`Updated: ${file}`);
}

edit(
  "app/api/auth/login/route.js",
  "/hod/dashboard",
  ': roles.includes("Registrar")',
  ': roles.includes("HOD") ? "/hod/dashboard" : roles.includes("Registrar")',
);
edit(
  "app/dashboard/page.js",
  'redirect("/hod/dashboard")',
  'if (!user) redirect("/");',
  'if (!user) redirect("/");\n  if (user.roles.includes("HOD")) redirect("/hod/dashboard");',
);
edit(
  "app/dashboard/page.js",
  'href="/dashboard/rooms"',
  "<section className={styles.profile}",
  '{user.roles.some((r) => r === "Student" || r === "Lecturer") && <p><a href="/dashboard/rooms">Request a room &rarr;</a></p>}\n      <section className={styles.profile}',
);
edit(
  "app/dashboard/page.js",
  'href="/dashboard/timetables"',
  "<section className={styles.profile}",
  '{user.roles.some((r) => r === "Student" || r === "Lecturer") && <p><a href="/dashboard/timetables">View timetables &rarr;</a></p>}\n      <section className={styles.profile}',
);
