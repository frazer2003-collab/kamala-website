import { randomUUID } from "node:crypto";
import { hasStaffSupabaseConfig } from "@/lib/supabase";
import type { StaffRole } from "@/lib/staff-roles";

export type StaffUserRecord = {
  id: string;
  email: string;
  label: string | null;
  role: StaffRole;
  emailNotifications: boolean;
  passwordHash: string | null;
  created_at: string;
};

/**
 * Local staff users when Supabase is not configured.
 * Used for local sign-in and browser checks; production keeps real staff rows.
 */
export function isStaffUsersLocalMock() {
  return process.env.KAMALA_DESK_MOCK === "1" && !hasStaffSupabaseConfig();
}

export function hasStaffUsersConfig() {
  return hasStaffSupabaseConfig() || isStaffUsersLocalMock();
}

type MockStore = {
  users: StaffUserRecord[];
};

const globalStore = globalThis as typeof globalThis & {
  __kamalaStaffUsersMock?: MockStore;
};

function seedStore(): MockStore {
  return { users: [] };
}

function store() {
  if (!globalStore.__kamalaStaffUsersMock) {
    globalStore.__kamalaStaffUsersMock = seedStore();
  }
  return globalStore.__kamalaStaffUsersMock;
}

export function listMockStaffUsers(): StaffUserRecord[] {
  return [...store().users].sort((left, right) =>
    left.created_at.localeCompare(right.created_at),
  );
}

export function getMockStaffUserByEmail(email: string): StaffUserRecord | null {
  const normalized = email.trim().toLowerCase();
  return store().users.find((user) => user.email === normalized) ?? null;
}

export function getMockStaffUserById(id: string): StaffUserRecord | null {
  return store().users.find((user) => user.id === id) ?? null;
}

export function insertMockStaffUser(input: {
  email: string;
  label: string | null;
  role: StaffRole;
  emailNotifications: boolean;
  passwordHash: string;
}): { user: StaffUserRecord } | { error: "duplicate" } {
  const email = input.email.trim().toLowerCase();
  if (store().users.some((user) => user.email === email)) {
    return { error: "duplicate" };
  }

  const user: StaffUserRecord = {
    id: randomUUID(),
    email,
    label: input.label,
    role: input.role,
    emailNotifications: input.emailNotifications,
    passwordHash: input.passwordHash,
    created_at: new Date().toISOString(),
  };
  store().users.push(user);
  return { user };
}

export function updateMockStaffUser(
  id: string,
  patch: Partial<
    Pick<StaffUserRecord, "email" | "label" | "role" | "emailNotifications" | "passwordHash">
  >,
): StaffUserRecord | { error: "missing" | "duplicate" } {
  const user = getMockStaffUserById(id);
  if (!user) {
    return { error: "missing" };
  }

  if (patch.email) {
    const email = patch.email.trim().toLowerCase();
    if (store().users.some((entry) => entry.email === email && entry.id !== id)) {
      return { error: "duplicate" };
    }
    user.email = email;
  }
  if (patch.label !== undefined) user.label = patch.label;
  if (patch.role) user.role = patch.role;
  if (patch.emailNotifications !== undefined) {
    user.emailNotifications = patch.emailNotifications;
  }
  if (patch.passwordHash !== undefined) user.passwordHash = patch.passwordHash;
  return user;
}

export function deleteMockStaffUser(id: string) {
  const before = store().users.length;
  store().users = store().users.filter((user) => user.id !== id);
  return store().users.length < before;
}
