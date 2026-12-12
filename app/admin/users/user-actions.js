
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  X,
  UserRound,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

import styles from "./user-actions.module.css";

const STATUSES = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
];

export default function UserActions({
  mode,
  user = null,
  roles = [],
}) {
  const router = useRouter();
  const isCreate = mode === "create";

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    status: user?.status || "ACTIVE",
    roleIds: user?.roleIds || [],
    password: "",
  });

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function toggleRole(roleId) {
    setForm((previous) => ({
      ...previous,
      roleIds: previous.roleIds.includes(roleId)
        ? previous.roleIds.filter((id) => id !== roleId)
        : [...previous.roleIds, roleId],
    }));
  }

  function openModal() {
    setError("");
    setSuccess("");

    setForm({
      fullName: user?.fullName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      status: user?.status || "ACTIVE",
      roleIds: user?.roleIds || [],
      password: "",
    });

    setOpen(true);
  }

  function closeModal() {
    if (loading) return;
    setOpen(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.fullName.trim()) {
      setError("Full name is required.");
      return;
    }

    if (!form.email.trim()) {
      setError("Email address is required.");
      return;
    }

    if (form.roleIds.length === 0) {
      setError("Please assign at least one role.");
      return;
    }

    if (isCreate && form.password.length < 10) {
      setError("Password must contain at least 10 characters.");
      return;
    }

    if (
      isCreate &&
      !(
        /[a-z]/.test(form.password) &&
        /[A-Z]/.test(form.password) &&
        /\d/.test(form.password) &&
        /[^A-Za-z0-9]/.test(form.password)
      )
    ) {
      setError(
        "Password must include uppercase, lowercase, number and special character."
      );
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      status: form.status,
      roleIds: form.roleIds,
    };

    if (isCreate) {
      payload.password = form.password;
    }

    setLoading(true);

    try {
      const endpoint = isCreate
        ? "/api/admin/users"
        : `/api/admin/users/${user.id}`;

      const response = await fetch(endpoint, {
        method: isCreate ? "POST" : "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setSuccess(
        isCreate
          ? "User created successfully."
          : "User updated successfully."
      );

      router.refresh();

      setTimeout(() => {
        setOpen(false);
      }, 700);
    } catch (err) {
      setError(err.message || "Unable to save user.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={
          isCreate
            ? styles.createButton
            : styles.updateButton
        }
        onClick={openModal}
      >
        {isCreate ? (
          <>
            <Plus size={17} />
            Create User
          </>
        ) : (
          <>
            <Pencil size={14} />
            Update
          </>
        )}
      </button>

      {open && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modal-title"
          >
            <header className={styles.modalHeader}>
              <div className={styles.modalIcon}>
                {isCreate ? (
                  <UserRound size={22} />
                ) : (
                  <Pencil size={21} />
                )}
              </div>

              <div className={styles.modalTitle}>
                <h2 id="user-modal-title">
                  {isCreate ? "Create User" : "Update User"}
                </h2>
                <p>
                  {isCreate
                    ? "Create a new campus account."
                    : "Modify this campus account."}
                </p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeModal}
                disabled={loading}
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </header>

            <form
              className={styles.modalForm}
              onSubmit={handleSubmit}
            >
              <div className={styles.formGroup}>
                <label htmlFor="user-full-name">
                  Full name
                </label>
                <input
                  id="user-full-name"
                  type="text"
                  maxLength={150}
                  value={form.fullName}
                  onChange={(event) =>
                    updateField("fullName", event.target.value)
                  }
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="user-email">
                  Email address
                </label>
                <input
                  id="user-email"
                  type="email"
                  maxLength={255}
                  value={form.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  placeholder="example@lnbti.lk"
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="user-phone">
                  Phone number
                </label>
                <input
                  id="user-phone"
                  type="tel"
                  maxLength={30}
                  value={form.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                  placeholder="Enter phone number"
                />
              </div>

              {isCreate && (
                <div className={styles.formGroup}>
                  <label htmlFor="user-password">
                    Initial password
                  </label>
                  <input
                    id="user-password"
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) =>
                      updateField("password", event.target.value)
                    }
                    placeholder="Minimum 10 characters"
                    minLength={10}
                    required
                  />
                  <small>
                    Include uppercase, lowercase, number and special character.
                  </small>
                </div>
              )}

              <div className={styles.formGroup}>
                <label htmlFor="user-status">
                  Account status
                </label>
                <select
                  id="user-status"
                  value={form.status}
                  onChange={(event) =>
                    updateField("status", event.target.value)
                  }
                >
                  {STATUSES.map((status) => (
                    <option
                      key={status.value}
                      value={status.value}
                    >
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label>
                  <ShieldCheck size={15} />
                  Assign roles
                </label>

                <div className={styles.roleOptions}>
                  {roles.map((role) => (
                    <label
                      className={styles.roleOption}
                      key={role.id}
                    >
                      <input
                        type="checkbox"
                        checked={form.roleIds.includes(role.id)}
                        onChange={() => toggleRole(role.id)}
                      />
                      <span>{role.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {error && (
                <div className={styles.errorMessage}>
                  {error}
                </div>
              )}

              {success && (
                <div className={styles.successMessage}>
                  {success}
                </div>
              )}

              <footer className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={closeModal}
                  disabled={loading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.saveButton}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <LoaderCircle
                        size={16}
                        className={styles.spinner}
                      />
                      Saving...
                    </>
                  ) : (
                    isCreate ? "Create User" : "Save Changes"
                  )}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
