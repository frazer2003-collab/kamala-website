import {
  calendarAccessForRole,
  staffRoleFromStored,
  type StaffRole,
} from "@/lib/staff-roles";
import {
  getMockStaffUserByEmail,
  isStaffUsersLocalMock,
  listMockStaffUsers,
} from "@/lib/staff-users-local-mock";
import {
  createStaffSupabaseClient,
  hasStaffSupabaseConfig,
  type StaffCalendarAccess,
} from "@/lib/supabase";

export type StaffNotificationEmail = {
  id: string;
  email: string;
  label: string | null;
  role: StaffRole;
  emailNotifications: boolean;
  calendarAccess: StaffCalendarAccess;
  hasPassword: boolean;
  created_at: string;
};

export type StaffLoginCredential = {
  email: string;
  role: StaffRole;
  calendarAccess: StaffCalendarAccess;
  passwordHash: string | null;
};

export type { StaffCalendarAccess, StaffRole };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidStaffNotificationEmail(value: string) {
  return emailPattern.test(value.trim().toLowerCase());
}

function mapRow(row: {
  id: string;
  email: string;
  label: string | null;
  role?: string | null;
  email_notifications?: boolean | null;
  calendar_access?: string | null;
  password_hash?: string | null;
  created_at: string;
}): StaffNotificationEmail {
  const role = staffRoleFromStored({
    role: row.role,
    calendarAccess: row.calendar_access,
  });
  const emailNotifications =
    typeof row.email_notifications === "boolean"
      ? row.email_notifications
      : row.calendar_access !== "read";

  return {
    id: row.id,
    email: row.email,
    label: row.label,
    role,
    emailNotifications,
    calendarAccess: calendarAccessForRole(role),
    hasPassword: Boolean(row.password_hash),
    created_at: row.created_at,
  };
}

function mapMockUser(user: {
  id: string;
  email: string;
  label: string | null;
  role: StaffRole;
  emailNotifications: boolean;
  passwordHash: string | null;
  created_at: string;
}): StaffNotificationEmail {
  return {
    id: user.id,
    email: user.email,
    label: user.label,
    role: user.role,
    emailNotifications: user.emailNotifications,
    calendarAccess: calendarAccessForRole(user.role),
    hasPassword: Boolean(user.passwordHash),
    created_at: user.created_at,
  };
}

const staffEmailSelect =
  "id, email, label, role, email_notifications, calendar_access, password_hash, created_at" as const;
const staffEmailSelectLegacy =
  "id, email, label, calendar_access, password_hash, created_at" as const;
const staffEmailSelectOldest = "id, email, label, calendar_access, created_at" as const;

export async function getStaffNotificationEmails(): Promise<StaffNotificationEmail[]> {
  if (isStaffUsersLocalMock()) {
    return listMockStaffUsers().map(mapMockUser);
  }

  if (!hasStaffSupabaseConfig()) {
    return [];
  }

  const supabase = createStaffSupabaseClient();
  const { data, error } = await supabase
    .from("staff_notification_emails")
    .select(staffEmailSelect)
    .order("created_at", { ascending: true });

  if (error || !data) {
    const fallback = await supabase
      .from("staff_notification_emails")
      .select(staffEmailSelectLegacy)
      .order("created_at", { ascending: true });

    if (fallback.error || !fallback.data) {
      const oldest = await supabase
        .from("staff_notification_emails")
        .select(staffEmailSelectOldest)
        .order("created_at", { ascending: true });

      if (oldest.error || !oldest.data) {
        const legacy = await supabase
          .from("staff_notification_emails")
          .select("id, email, label, created_at")
          .order("created_at", { ascending: true });

        if (legacy.error || !legacy.data) {
          return [];
        }

        return legacy.data.map((row) => mapRow(row));
      }

      return oldest.data.map((row) => mapRow(row));
    }

    return fallback.data.map((row) => mapRow(row));
  }

  return data.map((row) => mapRow(row));
}

export async function getStaffNotificationEmailByAddress(
  email: string,
): Promise<StaffNotificationEmail | null> {
  const normalized = email.trim().toLowerCase();
  if (!isValidStaffNotificationEmail(normalized)) {
    return null;
  }

  if (isStaffUsersLocalMock()) {
    const user = getMockStaffUserByEmail(normalized);
    return user ? mapMockUser(user) : null;
  }

  if (!hasStaffSupabaseConfig()) {
    return null;
  }

  const supabase = createStaffSupabaseClient();
  const { data, error } = await supabase
    .from("staff_notification_emails")
    .select(staffEmailSelect)
    .eq("email", normalized)
    .maybeSingle();

  if (error || !data) {
    const fallback = await supabase
      .from("staff_notification_emails")
      .select(staffEmailSelectLegacy)
      .eq("email", normalized)
      .maybeSingle();

    if (fallback.error || !fallback.data) {
      return null;
    }

    return mapRow(fallback.data);
  }

  return mapRow(data);
}

export async function getStaffLoginCredential(
  email: string,
): Promise<StaffLoginCredential | null> {
  const normalized = email.trim().toLowerCase();
  if (!isValidStaffNotificationEmail(normalized)) {
    return null;
  }

  if (isStaffUsersLocalMock()) {
    const user = getMockStaffUserByEmail(normalized);
    if (!user) {
      return null;
    }
    return {
      email: user.email,
      role: user.role,
      calendarAccess: calendarAccessForRole(user.role),
      passwordHash: user.passwordHash,
    };
  }

  if (!hasStaffSupabaseConfig()) {
    return null;
  }

  const supabase = createStaffSupabaseClient();
  const { data, error } = await supabase
    .from("staff_notification_emails")
    .select("email, role, email_notifications, calendar_access, password_hash")
    .eq("email", normalized)
    .maybeSingle();

  if (error || !data) {
    const fallback = await supabase
      .from("staff_notification_emails")
      .select("email, calendar_access, password_hash")
      .eq("email", normalized)
      .maybeSingle();

    if (fallback.error || !fallback.data) {
      const oldest = await supabase
        .from("staff_notification_emails")
        .select("email, calendar_access")
        .eq("email", normalized)
        .maybeSingle();

      if (oldest.error || !oldest.data) {
        return null;
      }

      const role = staffRoleFromStored({
        calendarAccess: oldest.data.calendar_access,
      });
      return {
        email: oldest.data.email,
        role,
        calendarAccess: calendarAccessForRole(role),
        passwordHash: null,
      };
    }

    const role = staffRoleFromStored({
      calendarAccess: fallback.data.calendar_access,
    });
    return {
      email: fallback.data.email,
      role,
      calendarAccess: calendarAccessForRole(role),
      passwordHash: fallback.data.password_hash ?? null,
    };
  }

  const role = staffRoleFromStored({
    role: data.role,
    calendarAccess: data.calendar_access,
  });
  return {
    email: data.email,
    role,
    calendarAccess: calendarAccessForRole(role),
    passwordHash: data.password_hash ?? null,
  };
}

export async function getStaffNotificationRecipients(): Promise<string[]> {
  const emails = await getStaffNotificationEmails();
  const optedIn = emails
    .filter((entry) => entry.emailNotifications)
    .map((entry) => entry.email);

  if (optedIn.length > 0) {
    return optedIn;
  }

  // No saved users yet — keep the env fallback for ops.
  if (emails.length === 0) {
    const fallback = process.env.STAFF_NOTIFICATION_EMAIL?.trim();
    return fallback ? [fallback] : [];
  }

  return [];
}
