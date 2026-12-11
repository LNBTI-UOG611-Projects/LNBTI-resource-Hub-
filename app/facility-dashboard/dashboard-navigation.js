"use client";

import { useEffect, useState } from "react";
import styles from "./facility-dashboard.module.css";

const icons = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  requests: <><path d="M8 4h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z" /><path d="M8 4v4H4M9 13h6M9 17h6" /></>,
  rooms: <><path d="M3 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M17 10h3a1 1 0 0 1 1 1v10M8 7h4M8 11h4M8 15h4M8 21v-3h4v3" /></>,
  issues: <><path d="M12 3 2.8 19a1.4 1.4 0 0 0 1.2 2h16a1.4 1.4 0 0 0 1.2-2L12 3Z" /><path d="M12 9v4M12 17h.01" /></>,
  activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
};

function NavigationIcon({ name }) {
  return (
    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  );
}

export default function DashboardNavigation({ items, pendingIssues }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeHref, setActiveHref] = useState(items[0]?.[1]);

  useEffect(() => {
    function syncActiveLink() {
      const currentHref = `#${window.location.hash.slice(1)}`;
      setActiveHref(items.some(([, href]) => href === currentHref) ? currentHref : items[0]?.[1]);
    }

    syncActiveLink();
    window.addEventListener("hashchange", syncActiveLink);
    return () => window.removeEventListener("hashchange", syncActiveLink);
  }, [items]);

  function closeMenu() {
    setIsOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className={styles.menuToggle}
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={isOpen}
        aria-controls="facility-navigation"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>
      <nav
        className={`${styles.navigation} ${isOpen ? styles.navigationOpen : ""}`}
        id="facility-navigation"
        aria-label="Facility dashboard"
      >
        {items.map(([label, href, icon]) => (
          <a
            className={`${styles.navLink} ${activeHref === href ? styles.navLinkActive : ""}`}
            href={href}
            key={label}
            aria-current={activeHref === href ? "location" : undefined}
            onClick={() => {
              setActiveHref(href);
              closeMenu();
            }}
          >
            <NavigationIcon name={icon} />
            <span>{label}</span>
            {label === "Assigned Issues" && pendingIssues > 0 && <span className={styles.navCount}>{pendingIssues}</span>}
          </a>
        ))}
      </nav>
    </>
  );
}
