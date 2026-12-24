export const STAFF_ROLES = ["admin", "desk", "housekeeping"] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export function isStaffRole(value: string): value is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(value);
}

export function formatStaffRole(role: StaffRole) {
  if (role === "admin") return "Admin";
  if (role === "desk") return "Desk";
  return "Housekeeping";
}

export function staffRoleCanWriteCalendar(role: StaffRole) {
  return role === "admin" || role === "desk";
}

/** Map a stored role, falling back to the old calendar_access values. */
export function staffRoleFromStored(input: {
  role?: string | null;
  calendarAccess?: string | null;
}): StaffRole {
  if (input.role && isStaffRole(input.role)) {
    return input.role;
  }
  if (input.calendarAccess === "read") {
    return "housekeeping";
  }
  return "desk";
}

export function calendarAccessForRole(role: StaffRole): "read" | "read_write" {
  return staffRoleCanWriteCalendar(role) ? "read_write" : "read";
}
