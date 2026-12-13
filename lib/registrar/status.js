// The room request workflow:
// PENDING_HOD -> (HOD) -> PENDING_REGISTRAR -> (Registrar) -> ALLOCATED
// Rejected: REJECTED_HOD or REJECTED_REGISTRAR. The HOD or Registrar can also CANCEL.
// PENDING and APPROVED are the older names. They are still read so no old request is lost.
export const WITH_HOD = ["PENDING_HOD", "PENDING"];
export const WITH_REGISTRAR = ["PENDING_REGISTRAR", "APPROVED"];
export const ALLOCATED = ["ALLOCATED", "COMPLETED"];
export const REJECTED = ["REJECTED_HOD", "REJECTED_REGISTRAR", "REJECTED"];
export const CLOSED = [...REJECTED, "CANCELLED"];
