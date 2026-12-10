"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import shared from "../registrar.module.css";

const LINKS = [
  { href: "/registrar/dashboard", label: "Dashboard" },
  { href: "/registrar/requests", label: "Room requests" },
  { href: "/registrar/calendar", label: "Room calendar" },
  { href: "/registrar/equipment", label: "Equipment bookings" },
  { href: "/registrar/scan", label: "Scan return" },
  { href: "/registrar/labels", label: "QR labels" },
];

export default function RegistrarNav() {
  const pathname = usePathname();
  return (
    <nav className={shared.navigation} aria-label="Registrar navigation">
      {LINKS.map((link, index) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`${shared.navigationLink} ${active ? shared.activeLink : ""}`}
          >
            <span className={shared.navigationNumber} aria-hidden="true">0{index + 1}</span>
            {link.label}
            {active && <span className={shared.activeDot} />}
          </Link>
        );
      })}
    </nav>
  );
}
