"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./welcome.module.css";

// ==========================================
// COOL CUSTOM SVG ICONS
// ==========================================
function Icon({ name, size = 18, strokeWidth = 2 }) {
  const paths = {
    home: <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></>,
    arrowUpRight: <><path d="M7 17L17 7"/><path d="M7 7h10v10"/></>,
    arrowRight: <><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></>,
    rocket: <><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></>,
    sparkles: <><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></>,
    menu: <><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></>,
    x: <><path d="M18 6 6 18"/><path d="m6 6 12 12"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    wrench: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z" />,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></>,
    twitter: <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />,
    github: <><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></>,
    linkedin: <><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4V9h4v1.5A5.96 5.96 0 0 1 16 8z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></>,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || null}
    </svg>
  );
}

const features = [
  {
    number: "01",
    icon: "grid",
    title: "Room Reservations",
    description: "Find available campus rooms and submit reservation requests with ease.",
  },
  {
    number: "02",
    icon: "shield",
    title: "Resource Borrowing",
    description: "Request campus equipment and keep track of your borrowing history.",
  },
  {
    number: "03",
    icon: "clock",
    title: "Timetable & Availability",
    description: "Check room availability and stay informed about campus schedules.",
  },
  {
    number: "04",
    icon: "wrench",
    title: "Issue Reporting",
    description: "Report campus facility issues and follow their progress.",
  },
  {
    number: "05",
    icon: "bell",
    title: "Notifications",
    description: "Receive updates about requests, approvals and campus activities.",
  },
  {
    number: "06",
    icon: "sparkles",
    title: "One Campus Workspace",
    description: "Access your campus services through one connected platform.",
  },
];

export default function WelcomePage() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <span className={styles.logo}>L</span>
          <span className={styles.brandText}>
            <strong>CampusFlow</strong>
            <small>LNBTI RESOURCE HUB</small>
          </span>
        </Link>

        <nav className={`${styles.nav} ${navOpen ? styles.mobileOpen : ""}`}>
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
            className={styles.navToggle}
            onClick={() => setNavOpen(!navOpen)}
            aria-label="Toggle navigation"
          >
            <Icon name={navOpen ? "x" : "menu"} size={20} />
          </button>
        </div>
      </header>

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
              Access CampusFlow{" "}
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

            <div className={styles.previewWelcome}>
              <span>WELCOME TO LNBTI</span>
              <strong>Everything connected.</strong>
              <p>Your campus services, all in one place.</p>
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
                <strong>Support</strong>
                <small>Issue tracking</small>
              </div>
            </div>

            <div className={styles.previewFooter}>
              <span className={styles.previewFooterDot} />
              One connected campus platform
            </div>
          </div>

          <div className={styles.floatingCard}>
            <span><Icon name="sparkles" size={22} /></span>
            <div>
              <strong>Campus, simplified.</strong>
              <small>Everything in one flow</small>
            </div>
          </div>
        </div>

        <div className={styles.heroDecoration}>CAMPUSFLOW</div>
      </section>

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
            <article className={styles.featureCard} key={feature.number}>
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

      <section id="about" className={styles.aboutSection}>
        <div>
          <span className={styles.sectionEyebrow}>BUILT FOR CAMPUS LIFE</span>
          <h2>Making campus services simpler and smarter.</h2>
          <p>
            CampusFlow brings students and campus services together
            through a single resource management platform at LNBTI.
          </p>
        </div>

        <Link href="/login" className={styles.aboutButton}>
          Enter your workspace{" "}
          <span className={styles.btnIcon}>
            <Icon name="arrowRight" size={16} />
          </span>
        </Link>
      </section>

      <footer className={styles.footer}>
        <Link href="/" className={styles.footerBrand}>
          <span className={styles.footerLogo}>L</span>
          CampusFlow
        </Link>

        <div className={styles.footerLinks}>
          <a href="#home"><Icon name="home" size={14} /> Home</a>
          <a href="#features"><Icon name="grid" size={14} /> Features</a>
          <a href="#about"><Icon name="info" size={14} /> About</a>
          <span>© 2026 LNBTI. All rights reserved.</span>
        </div>

        <div className={styles.footerSocial}>
          <a href="#" aria-label="Twitter"><Icon name="twitter" size={16} /></a>
          <a href="#" aria-label="GitHub"><Icon name="github" size={16} /></a>
          <a href="#" aria-label="LinkedIn"><Icon name="linkedin" size={16} /></a>
        </div>
      </footer>
    </main>
  );
}