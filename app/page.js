
"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "./welcome.module.css";

// ==========================================
// ICON COMPONENT
// ==========================================
function Icon({ name, size = 20 }) {
  const paths = {
    home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5", "M9 21v-7h6v7"],
    grid: ["M3 3h8v8H3z", "M13 3h8v8h-8z", "M3 13h8v8H3z", "M13 13h8v8h-8z"],
    info: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 11v5", "M12 7h.01"],
    arrowUpRight: ["M7 17 17 7", "M7 7h10v10"],
    arrowRight: ["M5 12h14", "m12 5 7 7-7 7"],
    shield: ["M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z", "m9 12 2 2 4-4"],
    clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 6v6l4 2"],
    wrench: ["M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 12l-3-3 3.7-2.7Z"],
    bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
    sparkles: ["m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z", "m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z"],
    menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
    x: ["M18 6 6 18", "M6 6l12 12"],
    twitter: ["M22 5.9a8.3 8.3 0 0 1-2.4.7 4.2 4.2 0 0 0 1.8-2.3 8.3 8.3 0 0 1-2.7 1 4.1 4.1 0 0 0-7 3.7 11.7 11.7 0 0 1-8.5-4.3 4.1 4.1 0 0 0 1.3 5.5 4 4 0 0 1-1.9-.5v.1a4.1 4.1 0 0 0 3.3 4 4.1 4.1 0 0 1-1.9.1 4.1 4.1 0 0 0 3.8 2.8A8.3 8.3 0 0 1 2 18.4a11.7 11.7 0 0 0 17.9-9.9v-.5A8.3 8.3 0 0 0 22 5.9Z"],
    github: ["M9 19c-5 1.5-5-2.5-7-3", "M16 22v-3.9a3.4 3.4 0 0 0-.9-2.7c3-.3 6.2-1.5 6.2-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6S18.6 1.2 16 3a13.3 13.3 0 0 0-7 0C6.4 1.2 5.2 1.5 5.2 1.5a4.8 4.8 0 0 0-.1 3.6 5.2 5.2 0 0 0-1.4 3.6c0 5.2 3.2 6.4 6.2 6.7A3.4 3.4 0 0 0 9 18.1V22"],
    linkedin: ["M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z", "M2 9h4v12H2z", "M4 4h.01"],
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {(paths[name] || []).map((path, index) => (
        <path d={path} key={index} />
      ))}
    </svg>
  );
}

// ==========================================
// FEATURE DATA
// ==========================================
const features = [
  {
    number: "01",
    icon: "grid",
    title: "Room Reservations",
    description:
      "Find available campus rooms and submit reservation requests with ease.",
  },
  {
    number: "02",
    icon: "shield",
    title: "Resource Borrowing",
    description:
      "Request campus equipment and keep track of your borrowing history.",
  },
  {
    number: "03",
    icon: "clock",
    title: "Timetable & Availability",
    description:
      "Check room availability and stay informed about campus schedules.",
  },
  {
    number: "04",
    icon: "wrench",
    title: "Issue Reporting",
    description:
      "Report campus facility issues and follow their progress.",
  },
  {
    number: "05",
    icon: "bell",
    title: "Notifications",
    description:
      "Receive updates about requests, approvals and campus activities.",
  },
  {
    number: "06",
    icon: "sparkles",
    title: "One Campus Workspace",
    description:
      "Access your campus services through one connected platform.",
  },
];

// ==========================================
// WELCOME PAGE
// ==========================================
export default function WelcomePage() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <main className={styles.page}>
      {/* HEADER */}
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <span className={styles.logo}>L</span>
          <span className={styles.brandText}>
            <strong>CampusFlow</strong>
            <small>LNBTI RESOURCE HUB</small>
          </span>
        </Link>

        <nav
          className={`${styles.nav} ${navOpen ? styles.mobileOpen : ""}`}
        >
          <a href="#home" onClick={() => setNavOpen(false)}>
            <Icon name="home" size={16} /> Home
          </a>

          <a href="#features" onClick={() => setNavOpen(false)}>
            <Icon name="grid" size={16} /> Features
          </a>

          <a href="#about" onClick={() => setNavOpen(false)}>
            <Icon name="info" size={16} /> About
          </a>
        </nav>

        <div className={styles.headerActions}>
          <Link href="/login" className={styles.loginLink}>
            Sign in
          </Link>

          <Link href="/register" className={styles.registerButton}>
            Get started
            <span className={styles.btnIcon}>
              <Icon name="arrowUpRight" size={16} />
            </span>
          </Link>

          <button
            type="button"
            className={styles.navToggle}
            onClick={() => setNavOpen((open) => !open)}
            aria-label="Toggle navigation"
            aria-expanded={navOpen}
          >
            <Icon name={navOpen ? "x" : "menu"} size={20} />
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section id="home" className={styles.hero}>
        <div className={styles.heroGlow} />

        <div className={styles.heroContent}>
          <div className={styles.eyebrow}>
            <span className={styles.liveDot} />
            LNBTI CAMPUS RESOURCE MANAGEMENT
          </div>

          <h1>
            Your campus.
            <br />
            <span>Everything in one flow.</span>
          </h1>

          <p className={styles.heroDescription}>
            Welcome to CampusFlow, your connected campus workspace.
            Book rooms, borrow resources, check availability and
            manage campus services with ease.
          </p>

          <div className={styles.heroActions}>
            <Link href="/login" className={styles.primaryButton}>
              Access CampusFlow
              <span className={styles.btnIcon}>
                <Icon name="arrowRight" size={16} />
              </span>
            </Link>

            <Link href="/register" className={styles.secondaryButton}>
              Create an account
            </Link>
          </div>

          <div className={styles.heroNote}>
            <span>✦</span>
            A smarter campus experience starts here.
          </div>
        </div>

        {/* DASHBOARD PREVIEW */}
        <div className={styles.heroVisual}>
          <div className={styles.visualOrb} />

          <div className={styles.dashboardPreview}>
            <div className={styles.previewHeader}>
              <div>
                <span className={styles.previewLabel}>CAMPUSFLOW</span>
                <h3>Your campus workspace</h3>
              </div>

              <span className={styles.previewIcon}>
                <Icon name="sparkles" size={20} />
              </span>
            </div>

            <div className={styles.previewGrid}>
              <div className={styles.previewCard}>
                <span><Icon name="grid" size={20} /></span>
                <strong>Rooms</strong>
                <small>Reservations</small>
              </div>

              <div className={styles.previewCard}>
                <span><Icon name="shield" size={20} /></span>
                <strong>Resources</strong>
                <small>Borrowing</small>
              </div>

              <div className={styles.previewCard}>
                <span><Icon name="clock" size={20} /></span>
                <strong>Timetable</strong>
                <small>Availability</small>
              </div>

              <div className={styles.previewCard}>
                <span><Icon name="wrench" size={20} /></span>
                <strong>Issues</strong>
                <small>Reporting</small>
              </div>
            </div>

            <div className={styles.previewFooter}>
              <span className={styles.previewFooterDot} />
              One connected campus platform
            </div>
          </div>

          <div className={styles.floatingCard}>
            <span>
              <Icon name="sparkles" size={22} />
            </span>
            <div>
              <strong>Campus, simplified.</strong>
              <small>Everything in one flow</small>
            </div>
          </div>
        </div>

        <div className={styles.heroDecoration}>CAMPUSFLOW</div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className={styles.featuresSection}>
        <div className={styles.sectionHeading}>
          <span className={styles.sectionEyebrow}>WHAT YOU CAN DO</span>
          <h2>One platform. Multiple possibilities.</h2>
          <p>
            Everything you need to manage and access campus resources,
            designed to work together.
          </p>
        </div>

        <div className={styles.featureGrid}>
          {features.map((feature) => (
            <article
              className={styles.featureCard}
              key={feature.number}
            >
              <div className={styles.featureTop}>
                <span className={styles.featureIcon}>
                  <Icon name={feature.icon} size={22} />
                </span>

                <span className={styles.featureNumber}>
                  {feature.number}
                </span>
              </div>

              <h3>{feature.title}</h3>
              <p>{feature.description}</p>

              <span className={styles.featureArrow}>
                <Icon name="arrowUpRight" size={18} />
              </span>
            </article>
          ))}
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className={styles.aboutSection}>
        <div>
          <span className={styles.sectionEyebrow}>
            BUILT FOR CAMPUS LIFE
          </span>

          <h2>Making campus services simpler and smarter.</h2>

          <p>
            CampusFlow brings students and campus services together
            through a single resource management platform at LNBTI.
          </p>
        </div>

        <Link href="/login" className={styles.aboutButton}>
          Enter your workspace
          <span className={styles.btnIcon}>
            <Icon name="arrowRight" size={16} />
          </span>
        </Link>
      </section>

      {/* FOOTER */}
      <footer className={styles.footer}>
        <Link href="/" className={styles.footerBrand}>
          <span className={styles.footerLogo}>L</span>
          CampusFlow
        </Link>

        <div className={styles.footerLinks}>
          <a href="#home">
            <Icon name="home" size={14} /> Home
          </a>

          <a href="#features">
            <Icon name="grid" size={14} /> Features
          </a>

          <a href="#about">
            <Icon name="info" size={14} /> About
          </a>

          <span>© 2026 LNBTI. All rights reserved.</span>
        </div>

        <div className={styles.footerSocial}>
          <a href="#" aria-label="Twitter">
            <Icon name="twitter" size={16} />
          </a>

          <a href="#" aria-label="GitHub">
            <Icon name="github" size={16} />
          </a>

          <a href="#" aria-label="LinkedIn">
            <Icon name="linkedin" size={16} />
          </a>
        </div>
      </footer>
    </main>
  );
}
