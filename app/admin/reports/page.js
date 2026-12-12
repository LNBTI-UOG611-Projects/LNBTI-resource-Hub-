
"use client";

import { useState } from "react";
import {
  FileText,
  Users,
  Package,
  CalendarDays,
  ClipboardList,
  Activity,
  Download,
  ArrowRight,
  Check,
  SlidersHorizontal,
  Table2,
} from "lucide-react";

import styles from "./reports.module.css";

const reportCategories = [
  {
    id: "users",
    label: "User Reports",
    description: "Accounts, roles and registrations",
    icon: Users,
    reports: [
      { id: "user-directory", label: "User Directory", description: "A complete list of registered campus users." },
      { id: "users-by-role", label: "Users by Role", description: "Distribution of users across assigned roles." },
      { id: "user-status", label: "Account Status", description: "Active, inactive and suspended accounts." },
      { id: "user-registrations", label: "User Registrations", description: "New account registrations over time." },
    ],
  },
  {
    id: "resources",
    label: "Resource Reports",
    description: "Inventory, conditions and borrowing",
    icon: Package,
    reports: [
      { id: "resource-inventory", label: "Resource Inventory", description: "A complete overview of registered resources." },
      { id: "resources-by-category", label: "Resources by Category", description: "Inventory distribution across resource categories." },
      { id: "resource-status", label: "Resource Status", description: "Available, reserved, borrowed and other statuses." },
      { id: "resource-condition", label: "Resource Condition", description: "Inventory condition and damaged resources." },
      { id: "loan-history", label: "Resource Loan History", description: "Borrowing and return records." },
    ],
  },
  {
    id: "rooms",
    label: "Room Bookings",
    description: "Requests, allocations and utilisation",
    icon: CalendarDays,
    reports: [
      { id: "room-requests", label: "Room Requests", description: "Overview of room booking requests." },
      { id: "room-allocations", label: "Room Allocations", description: "Confirmed, cancelled and completed allocations." },
      { id: "room-utilisation", label: "Room Utilisation", description: "Room usage across buildings and dates." },
    ],
  },
  {
    id: "issues",
    label: "Issue Reports",
    description: "Priorities and issue resolutions",
    icon: ClipboardList,
    reports: [
      { id: "issue-overview", label: "Issue Overview", description: "A complete overview of reported issues." },
      { id: "issues-by-priority", label: "Issues by Priority", description: "Distribution of issues by priority level." },
      { id: "issue-resolution", label: "Issue Resolution", description: "Resolved and outstanding issues." },
    ],
  },
  {
    id: "timetable",
    label: "Timetable Reports",
    description: "Uploads, versions and lectures",
    icon: CalendarDays,
    reports: [
      { id: "timetable-uploads", label: "Timetable Uploads", description: "Upload history and processing status." },
      { id: "lecture-schedule", label: "Lecture Schedule", description: "Lecture schedules across rooms and batches." },
    ],
  },
  {
    id: "activity",
    label: "System Activity",
    description: "Administrative and system records",
    icon: Activity,
    reports: [
      { id: "activity-log", label: "Activity Log", description: "Recorded actions across the system." },
      { id: "activity-by-user", label: "Activity by User", description: "Actions grouped by the users who performed them." },
      { id: "activity-by-entity", label: "Activity by Entity", description: "Activity grouped by affected system entities." },
    ],
  },
];

export default function ReportsPage() {
  const [categoryId, setCategoryId] = useState("users");
  const [reportId, setReportId] = useState("user-directory");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState("");

  const selectedCategory = reportCategories.find(
    (category) => category.id === categoryId
  );

  const selectedReport = selectedCategory.reports.find(
    (report) => report.id === reportId
  );

  function selectCategory(category) {
    setCategoryId(category.id);
    setReportId(category.reports[0].id);
    setGenerated(false);
    setError("");
  }

  function handleGenerate() {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError("The start date cannot be later than the end date.");
      setGenerated(false);
      return;
    }

    setError("");
    setGenerated(true);
  }

  function resetFilters() {
    setDateFrom("");
    setDateTo("");
    setGenerated(false);
    setError("");
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.breadcrumb}>Administration / Reports</p>
          <h1>Reports & Analytics</h1>
          <p>Generate and manage reports across your campus operations.</p>
        </div>
      </header>

      <section className={styles.introSection}>
        <div className={styles.introIcon}>
          <FileText size={22} />
        </div>
        <div>
          <h2>Custom Report Generator</h2>
          <p>
            Build reports from campus data by choosing a category,
            selecting a report and applying your filters.
          </p>
        </div>
      </section>

      <section className={styles.workspace}>
        <div className={styles.workspaceHeading}>
          <div>
            <span className={styles.sectionEyebrow}>REPORT WORKSPACE</span>
            <h2>Create a report</h2>
          </div>
          <span className={styles.configurationBadge}>
            <SlidersHorizontal size={13} />
            Custom configuration
          </span>
        </div>

        <div className={styles.workspaceGrid}>
          <aside className={styles.categoryPanel}>
            <div className={styles.panelHeading}>
              <h3>Report category</h3>
              <span>01</span>
            </div>
            <p className={styles.panelDescription}>
              Choose the area you want to analyse.
            </p>

            <div className={styles.categoryList}>
              {reportCategories.map((category) => {
                const Icon = category.icon;
                const active = category.id === categoryId;

                return (
                  <button
                    key={category.id}
                    type="button"
                    className={`${styles.categoryItem} ${
                      active ? styles.categoryItemActive : ""
                    }`}
                    onClick={() => selectCategory(category)}
                    aria-pressed={active}
                  >
                    <span className={styles.categoryItemIcon}>
                      <Icon size={18} />
                    </span>

                    <span className={styles.categoryItemText}>
                      <strong>{category.label}</strong>
                      <small>{category.description}</small>
                    </span>

                    {active && (
                      <span className={styles.categoryCheck}>
                        <Check size={13} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          <div className={styles.configurationPanel}>
            <div className={styles.panelHeading}>
              <h3>Report configuration</h3>
              <span>02</span>
            </div>

            <p className={styles.panelDescription}>
              Define the report and narrow down the information you need.
            </p>

            <div className={styles.selectedCategory}>
              <div className={styles.selectedCategoryIcon}>
                {(() => {
                  const Icon = selectedCategory.icon;
                  return <Icon size={19} />;
                })()}
              </div>
              <div>
                <small>SELECTED CATEGORY</small>
                <strong>{selectedCategory.label}</strong>
              </div>
            </div>

            <div className={styles.formFields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="reportType">Report type</label>
                <select
                  id="reportType"
                  value={reportId}
                  onChange={(event) => {
                    setReportId(event.target.value);
                    setGenerated(false);
                    setError("");
                  }}
                >
                  {selectedCategory.reports.map((report) => (
                    <option key={report.id} value={report.id}>
                      {report.label}
                    </option>
                  ))}
                </select>
                <p>{selectedReport.description}</p>
              </div>

              <div className={styles.fieldDivider} />

              <div className={styles.filterHeading}>
                <div>
                  <h4>Date range</h4>
                  <p>Optionally narrow your report by date.</p>
                </div>
                <span>OPTIONAL</span>
              </div>

              <div className={styles.dateFields}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="dateFrom">Start date</label>
                  <input
                    id="dateFrom"
                    type="date"
                    value={dateFrom}
                    onChange={(event) => {
                      setDateFrom(event.target.value);
                      setGenerated(false);
                      setError("");
                    }}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="dateTo">End date</label>
                  <input
                    id="dateTo"
                    type="date"
                    min={dateFrom || undefined}
                    value={dateTo}
                    onChange={(event) => {
                      setDateTo(event.target.value);
                      setGenerated(false);
                      setError("");
                    }}
                  />
                </div>
              </div>

              <div className={styles.filterNote}>
                <SlidersHorizontal size={14} />
                More filters will be available depending on the report type.
              </div>

              {error && (
                <p className={styles.errorMessage}>{error}</p>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.resetButton}
                  onClick={resetFilters}
                >
                  Reset filters
                </button>

                <button
                  type="button"
                  className={styles.generateButton}
                  onClick={handleGenerate}
                >
                  Generate Report
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.resultsSection}>
        <div className={styles.resultsHeading}>
          <div>
            <span className={styles.sectionEyebrow}>REPORT OUTPUT</span>
            <h2>Report preview</h2>
            <p>Review your report results here.</p>
          </div>

          <button
            type="button"
            className={styles.exportButton}
            disabled
            title="Export will be enabled when database results are available."
          >
            <Download size={15} />
            Export report
          </button>
        </div>

        <div className={styles.resultsBody}>
          {generated ? (
            <div className={styles.generatedState}>
              <div className={styles.generatedIcon}>
                <Check size={22} />
              </div>
              <h3>Report configuration prepared</h3>
              <p>
                Your report settings are ready. Actual database results
                will appear here once report generation is connected.
              </p>

              <div className={styles.reportSummary}>
                <div>
                  <small>Category</small>
                  <strong>{selectedCategory.label}</strong>
                </div>
                <div>
                  <small>Report type</small>
                  <strong>{selectedReport.label}</strong>
                </div>
                <div>
                  <small>Date range</small>
                  <strong>
                    {dateFrom || dateTo
                      ? `${dateFrom || "Any"} — ${dateTo || "Any"}`
                      : "All dates"}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <Table2 size={25} />
              </div>
              <h3>Your report will appear here</h3>
              <p>
                Select a report category and configure your options.
                Your generated results will be displayed in this area.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
