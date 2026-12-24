import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getStaffNotificationRecipients } from "./staff-notification-emails";
import {
  insertMockStaffUser,
  isStaffUsersLocalMock,
} from "./staff-users-local-mock";

describe("staff notification recipients", () => {
  it("sends only to users whose email notifications checkbox is ticked", async () => {
    const previousMock = process.env.KAMALA_DESK_MOCK;
    const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const previousKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const previousFallback = process.env.STAFF_NOTIFICATION_EMAIL;

    process.env.KAMALA_DESK_MOCK = "1";
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.STAFF_NOTIFICATION_EMAIL = "fallback@example.com";

    const globalStore = globalThis as typeof globalThis & {
      __kamalaStaffUsersMock?: { users: unknown[] };
    };
    globalStore.__kamalaStaffUsersMock = { users: [] };

    try {
      assert.equal(isStaffUsersLocalMock(), true);
      assert.deepEqual(await getStaffNotificationRecipients(), [
        "fallback@example.com",
      ]);

      insertMockStaffUser({
        email: "alerts@example.com",
        label: "Desk",
        role: "desk",
        emailNotifications: true,
        passwordHash: "hash",
      });
      insertMockStaffUser({
        email: "quiet-admin@example.com",
        label: "Owner",
        role: "admin",
        emailNotifications: false,
        passwordHash: "hash",
      });
      insertMockStaffUser({
        email: "clean@example.com",
        label: "Rooms",
        role: "housekeeping",
        emailNotifications: true,
        passwordHash: "hash",
      });

      assert.deepEqual(await getStaffNotificationRecipients(), [
        "alerts@example.com",
        "clean@example.com",
      ]);
    } finally {
      globalStore.__kamalaStaffUsersMock = { users: [] };
      if (previousMock === undefined) delete process.env.KAMALA_DESK_MOCK;
      else process.env.KAMALA_DESK_MOCK = previousMock;
      if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
      if (previousKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = previousKey;
      if (previousFallback === undefined) delete process.env.STAFF_NOTIFICATION_EMAIL;
      else process.env.STAFF_NOTIFICATION_EMAIL = previousFallback;
    }
  });
});
