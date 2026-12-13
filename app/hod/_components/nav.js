"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import shared from "../../registrar/registrar.module.css";

const LINKS = [
  { href: "/hod/dashboard", label: "Dashboard" },
  { href: "/hod/requests", label: "Room requests" },
  { href: "/hod/timetables", label: "Timetables" },
];

export default function HodNav() {
  const pathname = usePathname();
  return (
    <nav className={shared.navigation} aria-label="HOD navigation">
      {LINKS.map((link, index) => {
        const active = pathname === link.href;
        return (
          <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`${shared.navigationLink} ${active ? shared.activeLink : ""}`}>
            <span className={shared.navigationNumber} aria-hidden="true">0{index + 1}</span>
            {link.label}
            {active && <span className={shared.activeDot} />}
          </Link>
        );
      })}
    </nav>
  );
}
