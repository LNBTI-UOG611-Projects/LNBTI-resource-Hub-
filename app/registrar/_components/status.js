// Short names for the buttons and badges (also used by the HOD pages).
export const WITH_HOD = ["PENDING_HOD", "PENDING"];
export const WITH_REGISTRAR = ["PENDING_REGISTRAR", "APPROVED"];

const LABELS = {
  PENDING_HOD: "With HOD",
  PENDING: "With HOD",
  PENDING_REGISTRAR: "With Registrar",
  APPROVED: "With Registrar",
  REJECTED_HOD: "Rejected by HOD",
  REJECTED_REGISTRAR: "Rejected by Registrar",
  REJECTED: "Rejected",
  ALLOCATED: "Allocated",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

export const statusLabel = (status) => LABELS[status] ?? status;
