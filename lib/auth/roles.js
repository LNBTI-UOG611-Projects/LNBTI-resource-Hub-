export const STUDENT_ROLE_NAME = "Student";
export const SYSTEM_MANAGER_ROLE_NAME = "System Manager";
export const FACILITY_OFFICER_ROLE_NAME = "Facility Officer";

export const PRIVILEGED_REGISTRATION_ROLES = [
  "Lecturer",
  "HOD",
  FACILITY_OFFICER_ROLE_NAME,
];

export const PUBLIC_REGISTRATION_ROLES = [
  STUDENT_ROLE_NAME,
  ...PRIVILEGED_REGISTRATION_ROLES,
];

export function getRoleNames(userRoles = []) {
  return userRoles.map(({ role }) => role.name);
}
export const REGISTRAR_ROLE_NAME = "Registrar";

export const FACILITY_OFFICER_ROLE_NAME = 'Facility Officer';
