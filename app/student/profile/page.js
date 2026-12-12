
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dashboardStyles from "../student.module.css";
import styles from "./profile.module.css";

const navItems = [
  { icon: "grid", label: "Dashboard", href: "/student" },
  { icon: "door", label: "Room Requests", href: "/student/rooms" },
  { icon: "box", label: "Resource Borrowing", href: "/student/resources" },
  { icon: "wrench", label: "Report Issues", href: "/student/issues" },
];

const accountItems = [
  { icon: "bell", label: "Notifications", href: "/student/notifications" },
  { icon: "user", label: "My Profile", href: "/student/profile" },
];

function Icon({ name, size = 20 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    door: <><path d="M4 21h16"/><path d="M6 21V3h12v18"/><path d="M14 12h.01"/></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8"/><path d="M12 13v9"/></>,
    wrench: <><path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3 3.7-3.7Z"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    menu: <><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></>,
    close: <><path d="m18 6-12 12"/><path d="m6 6 12 12"/></>,
    upload: <><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/></>,
    camera: <><path d="M14 5h-4l-2 3H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3l-2-3Z"/><circle cx="12" cy="13" r="3"/></>,
    edit: <><path d="m16 4 4 4"/><path d="M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15v5Z"/></>,
    save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8"/><path d="M12 13v9"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    alert: <><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></>,
    logout: <><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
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
      {paths[name] || paths.user}
    </svg>
  );
}

function StatusBadge({ status }) {
  const value = String(status || "UNKNOWN").toUpperCase();

  let className = styles.statusPending;

  if (["APPROVED", "ALLOCATED", "FULFILLED", "RETURNED", "COMPLETED"].includes(value)) {
    className = styles.statusSuccess;
  } else if (["REJECTED", "REJECTED_HOD", "REJECTED_REGISTRAR", "CANCELLED", "LOST"].includes(value)) {
    className = styles.statusRejected;
  } else if (["ACTIVE", "BORROWED", "OVERDUE"].includes(value)) {
    className = styles.statusActive;
  } else if (["PARTIALLY_FULFILLED"].includes(value)) {
    className = styles.statusPartial;
  }

  const label = value.replaceAll("_", " ");

  return <span className={`${styles.statusBadge} ${className}`}>{label}</span>;
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [roomRequests, setRoomRequests] = useState([]);
  const [resourceRequests, setResourceRequests] = useState([]);

  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: "", phone: "" });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profileImage, setProfileImage] = useState("");
  const fileInputRef = useRef(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const [profileResponse, requestsResponse] = await Promise.all([
        fetch("/api/student/profile", { cache: "no-store" }),
        fetch("/api/student/my-requests", { cache: "no-store" }),
      ]);

      const profileData = await profileResponse.json();
      const requestsData = await requestsResponse.json();

      if (!profileResponse.ok) {
        throw new Error(profileData.error || "Unable to load profile.");
      }

      if (!requestsResponse.ok) {
        throw new Error(requestsData.error || "Unable to load your requests.");
      }

      setProfile(profileData.profile);
      setForm({
        fullName: profileData.profile.fullName || "",
        phone: profileData.profile.phone || "",
      });

      setRoomRequests(requestsData.roomRequests || []);
      setResourceRequests(requestsData.resourceRequests || []);
    } catch (error) {
      setPageError(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    return () => {
      if (profileImage.startsWith("blob:")) {
        URL.revokeObjectURL(profileImage);
      }
    };
  }, [profileImage]);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setSuccessMessage("");

    try {
      const response = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          phone: form.phone,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update profile.");
      }

      setProfile(data.profile);
      setForm({
        fullName: data.profile.fullName || "",
        phone: data.profile.phone || "",
      });

      setEditing(false);
      setSuccessMessage("Your profile has been updated successfully.");
    } catch (error) {
      setSaveError(error.message || "Unable to save your changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setSaveError("Please select a valid image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setSaveError("Image size must be less than 5 MB.");
      return;
    }

    setSaveError("");
    setSuccessMessage("");

    setProfileImage(URL.createObjectURL(file));
  };

  const totalRequests = roomRequests.length + resourceRequests.length;
  const pendingRequests = [...roomRequests, ...resourceRequests].filter(
    (request) =>
      ["PENDING", "PENDING_HOD", "PENDING_REGISTRAR"].includes(request.status)
  ).length;

  const completedRequests = [...roomRequests, ...resourceRequests].filter(
    (request) =>
      ["APPROVED", "ALLOCATED", "FULFILLED", "COMPLETED"].includes(request.status)
  ).length;

  const displayName = profile?.fullName || "Student";
  const initial = displayName.charAt(0).toUpperCase();

  const changeTab = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <span className={styles.loader} />
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (pageError && !profile) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.errorCard}>
          <Icon name="alert" size={30} />
          <h2>Unable to load your profile</h2>
          <p>{pageError}</p>
          <button type="button" onClick={loadData}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${dashboardStyles.dashboard} ${
        sidebarCollapsed ? dashboardStyles.dashboardCollapsed : ""
      }`}
    >
      {/* MOBILE HEADER */}
      <header className={dashboardStyles.mobileHeader}>
        <button
          type="button"
          className={dashboardStyles.menuToggle}
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation"
        >
          <Icon name="menu" size={23} />
        </button>

        <div className={dashboardStyles.brand}>
          <div className={dashboardStyles.logo}>CF</div>
          <strong>CampusFlow</strong>
        </div>

        <div className={dashboardStyles.avatar}>
          {initial}
        </div>
      </header>

      {mobileMenuOpen && (
        <button
          type="button"
          className={dashboardStyles.mobileOverlay}
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`${dashboardStyles.sidebar} ${
          sidebarCollapsed ? dashboardStyles.sidebarCollapsed : ""
        } ${mobileMenuOpen ? dashboardStyles.sidebarOpen : ""}`}
      >
        <div className={dashboardStyles.sidebarTop}>
          <button
            type="button"
            className={dashboardStyles.collapseToggle}
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label="Toggle sidebar"
          >
            <Icon name={sidebarCollapsed ? "chevron" : "menu"} size={17} />
          </button>
        </div>

        <div className={dashboardStyles.brand}>
          <div className={dashboardStyles.logo}>CF</div>
          <div className={dashboardStyles.brandText}>
            <h2>CampusFlow</h2>
            <span>STUDENT PORTAL</span>
          </div>
        </div>

        <div className={dashboardStyles.sidebarScroll}>
          <p className={dashboardStyles.menuLabel}>MAIN MENU</p>

          <nav className={dashboardStyles.navigation}>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={dashboardStyles.navLink}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className={dashboardStyles.navIconWrapper}>
                  <Icon name={item.icon} />
                </span>
                <span className={dashboardStyles.navText}>{item.label}</span>
              </Link>
            ))}
          </nav>

          <p className={dashboardStyles.menuLabel}>ACCOUNT</p>

          <nav className={dashboardStyles.navigation}>
            {accountItems.map((item) => {
              const active = item.href === "/student/profile";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={
                    active
                      ? dashboardStyles.activeLink
                      : dashboardStyles.navLink
                  }
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span className={dashboardStyles.navIconWrapper}>
                    <Icon name={item.icon} />
                  </span>
                  <span className={dashboardStyles.navText}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={dashboardStyles.sidebarBottom}>
          <div className={dashboardStyles.helpCard}>
            <div className={dashboardStyles.helpIcon}>
              <Icon name="alert" size={17} />
            </div>
            <div className={dashboardStyles.helpText}>
              <strong>Need assistance?</strong>
              <p>Contact your campus administrator.</p>
            </div>
          </div>

          <Link
            href="/student"
            className={dashboardStyles.logoutButton}
            title="Back to Dashboard"
          >
            <Icon name="logout" size={18} />
            <span className={dashboardStyles.navText}>Back to Dashboard</span>
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className={`${dashboardStyles.mainContent} ${styles.mainContent}`}>
        <div className={dashboardStyles.topbar}>
          <div>
            <span className={dashboardStyles.breadcrumb}>
              Student Portal / Account
            </span>
            <h2>My Profile</h2>
          </div>

          <div className={dashboardStyles.topbarRight}>
            <Link
              href="/student/notifications"
              className={dashboardStyles.notificationButton}
              aria-label="Notifications"
            >
              <Icon name="bell" />
            </Link>

            <div className={dashboardStyles.profile}>
              <div className={dashboardStyles.avatar}>
                {initial}
              </div>
              <div className={dashboardStyles.profileInfo}>
                <strong>{displayName}</strong>
                <span>Student</span>
              </div>
            </div>
          </div>
        </div>

        {/* PROFILE HERO */}
        <section className={styles.hero}>
          <div className={styles.heroGlowOne} />
          <div className={styles.heroGlowTwo} />

          <div className={styles.heroContent}>
            <span className={styles.heroEyebrow}>YOUR CAMPUS ACCOUNT</span>
            <h1>My Profile</h1>
            <p>
              Manage your personal information and keep track of your campus
              requests in one place.
            </p>
          </div>

          <div className={styles.heroMark}>
            <Icon name="user" size={42} />
          </div>
        </section>

        {/* FEEDBACK */}
        {successMessage && (
          <div className={styles.successMessage}>
            <Icon name="check" size={18} />
            {successMessage}
            <button type="button" onClick={() => setSuccessMessage("")}>×</button>
          </div>
        )}

        {pageError && (
          <div className={styles.errorMessage}>{pageError}</div>
        )}

        {/* TAB NAVIGATION */}
        <div className={styles.tabs}>
          {[
            { id: "overview", label: "Overview", icon: "grid" },
            { id: "personal", label: "Personal Details", icon: "user" },
            { id: "rooms", label: "Room Requests", icon: "door" },
            { id: "resources", label: "Item Borrowing", icon: "package" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`${styles.tabButton} ${
                activeTab === tab.id ? styles.activeTab : ""
              }`}
              onClick={() => changeTab(tab.id)}
            >
              <Icon name={tab.icon} size={17} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <section className={styles.contentSection}>
            <div className={styles.overviewGrid}>
              <div className={styles.overviewCard}>
                <div className={`${styles.overviewIcon} ${styles.purpleIcon}`}>
                  <Icon name="user" size={22} />
                </div>
                <span>Account</span>
                <strong>Active</strong>
                <small>Your student account is active.</small>
              </div>

              <div className={styles.overviewCard}>
                <div className={`${styles.overviewIcon} ${styles.coralIcon}`}>
                  <Icon name="package" size={22} />
                </div>
                <span>Total Requests</span>
                <strong>{totalRequests}</strong>
                <small>Room and item borrowing requests.</small>
              </div>

              <div className={styles.overviewCard}>
                <div className={`${styles.overviewIcon} ${styles.yellowIcon}`}>
                  <Icon name="clock" size={22} />
                </div>
                <span>Pending Requests</span>
                <strong>{pendingRequests}</strong>
                <small>Requests awaiting a decision.</small>
              </div>

              <div className={styles.overviewCard}>
                <div className={`${styles.overviewIcon} ${styles.greenIcon}`}>
                  <Icon name="check" size={22} />
                </div>
                <span>Approved / Completed</span>
                <strong>{completedRequests}</strong>
                <small>Requests approved or completed.</small>
              </div>
            </div>

            <div className={styles.overviewColumns}>
              <div className={styles.whiteCard}>
                <div className={styles.cardHeading}>
                  <div>
                    <span className={styles.cardEyebrow}>ACCOUNT INFORMATION</span>
                    <h3>Personal Information</h3>
                  </div>
                  <button
                    type="button"
                    className={styles.textAction}
                    onClick={() => changeTab("personal")}
                  >
                    Edit profile <Icon name="chevron" size={15} />
                  </button>
                </div>

                <div className={styles.infoList}>
                  <div>
                    <span>Full Name</span>
                    <strong>{profile?.fullName || "—"}</strong>
                  </div>
                  <div>
                    <span>Email Address</span>
                    <strong>{profile?.email || "—"}</strong>
                  </div>
                  <div>
                    <span>Phone Number</span>
                    <strong>{profile?.phone || "Not provided"}</strong>
                  </div>
                  <div>
                    <span>Account Status</span>
                    <StatusBadge status={profile?.status} />
                  </div>
                </div>
              </div>

              <div className={styles.whiteCard}>
                <div className={styles.cardHeading}>
                  <div>
                    <span className={styles.cardEyebrow}>RECENT ACTIVITY</span>
                    <h3>Recent Requests</h3>
                  </div>
                </div>

                {totalRequests === 0 ? (
                  <div className={styles.emptyState}>
                    <Icon name="package" size={28} />
                    <strong>No requests yet</strong>
                    <p>Your submitted requests will appear here.</p>
                  </div>
                ) : (
                  <div className={styles.recentList}>
                    {[...roomRequests.map((r) => ({ ...r, kind: "Room Request" })),
                      ...resourceRequests.map((r) => ({ ...r, kind: "Item Borrowing" }))]
                      .slice(0, 5)
                      .map((request) => (
                        <div className={styles.recentItem} key={`${request.kind}-${request.id}`}>
                          <div className={styles.recentIcon}>
                            <Icon name={request.kind === "Room Request" ? "door" : "package"} size={18} />
                          </div>
                          <div className={styles.recentInfo}>
                            <strong>{request.kind} #{request.id}</strong>
                            <span>{formatDate(request.createdAt)}</span>
                          </div>
                          <StatusBadge status={request.status} />
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* PERSONAL DETAILS */}
        {activeTab === "personal" && (
          <section className={styles.personalSection}>
            <div className={styles.personalBanner}>
              <div className={styles.personalBannerGlow} />
              <span>PERSONAL ACCOUNT SETTINGS</span>
              <h2>Your Personal Details</h2>
              <p>Keep your contact information accurate and up to date.</p>

              <div className={styles.avatarUpload}>
                <div className={styles.largeAvatar}>
                  {profileImage ? (
                    <img src={profileImage} alt="Profile preview" />
                  ) : (
                    initial
                  )}
                </div>

                <div className={styles.avatarUploadInfo}>
                  <strong>{displayName}</strong>
                  <span>Student account</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Icon name="camera" size={15} />
                    Change Photo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleImageChange}
                  />
                </div>
              </div>
            </div>

            <form className={styles.personalForm} onSubmit={handleSave}>
              <div className={styles.formHeading}>
                <div>
                  <span>PROFILE INFORMATION</span>
                  <h3>Personal Information</h3>
                  <p>Update the details associated with your student account.</p>
                </div>

                {!editing && (
                  <button
                    type="button"
                    className={styles.editButton}
                    onClick={() => {
                      setEditing(true);
                      setSaveError("");
                      setSuccessMessage("");
                    }}
                  >
                    <Icon name="edit" size={16} /> Edit Details
                  </button>
                )}
              </div>

              {saveError && (
                <div className={styles.errorMessage}>{saveError}</div>
              )}

              <div className={styles.formGrid}>
                <label className={styles.formField}>
                  <span>Full Name</span>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(event) =>
                      setForm({ ...form, fullName: event.target.value })
                    }
                    disabled={!editing}
                    required
                    minLength={2}
                    maxLength={150}
                  />
                </label>

                <label className={styles.formField}>
                  <span>Email Address</span>
                  <input
                    type="email"
                    value={profile?.email || ""}
                    disabled
                  />
                  <small>Email address cannot be changed here.</small>
                </label>

                <label className={styles.formField}>
                  <span>Phone Number</span>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(event) =>
                      setForm({ ...form, phone: event.target.value })
                    }
                    disabled={!editing}
                    maxLength={30}
                    placeholder="Enter your phone number"
                  />
                </label>

                <label className={styles.formField}>
                  <span>Account Status</span>
                  <input
                    type="text"
                    value={profile?.status || ""}
                    disabled
                  />
                </label>
              </div>

              {editing && (
                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={() => {
                      setForm({
                        fullName: profile?.fullName || "",
                        phone: profile?.phone || "",
                      });
                      setEditing(false);
                      setSaveError("");
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className={styles.saveButton}
                    disabled={saving}
                  >
                    <Icon name="save" size={16} />
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              )}
            </form>
          </section>
        )}

        {/* ROOM REQUESTS */}
        {activeTab === "rooms" && (
          <section className={styles.contentSection}>
            <div className={styles.sectionTitle}>
              <div>
                <span>REQUEST HISTORY</span>
                <h2>My Room Requests</h2>
                <p>View the status and details of your room booking requests.</p>
              </div>
              <span className={styles.countBadge}>{roomRequests.length} Requests</span>
            </div>

            {roomRequests.length === 0 ? (
              <div className={styles.emptyLarge}>
                <div><Icon name="door" size={34} /></div>
                <h3>No room requests found</h3>
                <p>Your room booking requests will appear here after you submit them.</p>
                <Link href="/student/rooms">Go to Room Requests <Icon name="chevron" size={15} /></Link>
              </div>
            ) : (
              <div className={styles.requestList}>
                {roomRequests.map((request) => (
                  <article className={styles.requestCard} key={request.id}>
                    <div className={styles.requestCardTop}>
                      <div>
                        <span className={styles.requestNumber}>ROOM REQUEST #{request.id}</span>
                        <h3>{request.building?.name || "Campus Building"}</h3>
                      </div>
                      <StatusBadge status={request.status} />
                    </div>

                    <div className={styles.requestDetailsGrid}>
                      <div>
                        <span>Requested Room</span>
                        <strong>
                          {request.requestedRoom
                            ? `${request.requestedRoom.name} (${request.requestedRoom.code})`
                            : "No specific room"}
                        </strong>
                      </div>
                      <div>
                        <span>Request Date</span>
                        <strong>{formatDate(request.requestDate)}</strong>
                      </div>
                      <div>
                        <span>Time</span>
                        <strong>{request.startTime || "—"} – {request.endTime || "—"}</strong>
                      </div>
                      <div>
                        <span>Participants</span>
                        <strong>{request.participants}</strong>
                      </div>
                    </div>

                    <div className={styles.requestPurpose}>
                      <span>Purpose</span>
                      <p>{request.purpose}</p>
                    </div>

                    {request.reviewNote && (
                      <div className={styles.reviewNote}>
                        <strong><Icon name="alert" size={16} /> Review Note</strong>
                        <p>{request.reviewNote}</p>
                      </div>
                    )}

                    <div className={styles.requestFooter}>
                      <span>Submitted: {formatDateTime(request.createdAt)}</span>
                      {request.reviewedAt && (
                        <span>Reviewed: {formatDateTime(request.reviewedAt)}</span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* RESOURCE REQUESTS */}
        {activeTab === "resources" && (
          <section className={styles.contentSection}>
            <div className={styles.sectionTitle}>
              <div>
                <span>RESOURCE HISTORY</span>
                <h2>My Item Borrowing Requests</h2>
                <p>Track your requested equipment, borrowing and returns.</p>
              </div>
              <span className={styles.countBadge}>{resourceRequests.length} Requests</span>
            </div>

            {resourceRequests.length === 0 ? (
              <div className={styles.emptyLarge}>
                <div><Icon name="package" size={34} /></div>
                <h3>No borrowing requests found</h3>
                <p>Your item borrowing requests will appear here after submission.</p>
                <Link href="/student/resources">Go to Resource Borrowing <Icon name="chevron" size={15} /></Link>
              </div>
            ) : (
              <div className={styles.requestList}>
                {resourceRequests.map((request) => (
                  <article className={styles.requestCard} key={request.id}>
                    <div className={styles.requestCardTop}>
                      <div>
                        <span className={styles.requestNumber}>BORROWING REQUEST #{request.id}</span>
                        <h3>Resource Borrowing</h3>
                      </div>
                      <StatusBadge status={request.status} />
                    </div>

                    <div className={styles.requestDetailsGrid}>
                      <div>
                        <span>Requested From</span>
                        <strong>{formatDateTime(request.requestedFrom)}</strong>
                      </div>
                      <div>
                        <span>Due Date</span>
                        <strong>{formatDateTime(request.dueAt)}</strong>
                      </div>
                    </div>

                    <div className={styles.requestPurpose}>
                      <span>Purpose</span>
                      <p>{request.purpose}</p>
                    </div>

                    <div className={styles.itemList}>
                      <strong className={styles.itemListTitle}>
                        Requested Items ({request.items.length})
                      </strong>

                      {request.items.map((item) => (
                        <div className={styles.borrowedItem} key={item.id}>
                          <div className={styles.itemIcon}>
                            <Icon name="package" size={19} />
                          </div>
                          <div className={styles.itemInfo}>
                            <strong>{item.resource.name}</strong>
                            <span>Asset Tag: {item.resource.assetTag}</span>
                            {item.loans.length > 0 && (
                              <div className={styles.loanInfo}>
                                {item.loans.map((loan) => (
                                  <div key={loan.id}>
                                    <StatusBadge status={loan.status} />
                                    <small>
                                      Issued: {formatDate(loan.issuedAt)} · Due: {formatDate(loan.dueAt)}
                                    </small>
                                    {loan.returnedAt && (
                                      <small>Returned: {formatDate(loan.returnedAt)}</small>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          <StatusBadge status={item.resource.status} />
                        </div>
                      ))}
                    </div>

                    {request.reviewNote && (
                      <div className={styles.reviewNote}>
                        <strong><Icon name="alert" size={16} /> Review Note</strong>
                        <p>{request.reviewNote}</p>
                      </div>
                    )}

                    <div className={styles.requestFooter}>
                      <span>Submitted: {formatDateTime(request.createdAt)}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <footer className={dashboardStyles.footer}>
          © 2026 CampusFlow · Student Portal
        </footer>
      </main>
    </div>
  );
}
