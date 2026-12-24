import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calendarAccessForRole,
  formatStaffRole,
  isStaffRole,
  staffRoleCanWriteCalendar,
  staffRoleFromStored,
} from "./staff-roles";

describe("staff roles", () => {
  it("accepts only admin, desk, and housekeeping", () => {
    assert.equal(isStaffRole("admin"), true);
    assert.equal(isStaffRole("desk"), true);
    assert.equal(isStaffRole("housekeeping"), true);
    assert.equal(isStaffRole("read_write"), false);
    assert.equal(isStaffRole("read"), false);
  });

  it("maps old calendar access onto the new roles", () => {
    assert.equal(staffRoleFromStored({ role: "admin" }), "admin");
    assert.equal(staffRoleFromStored({ calendarAccess: "read" }), "housekeeping");
    assert.equal(staffRoleFromStored({ calendarAccess: "read_write" }), "desk");
    assert.equal(staffRoleFromStored({}), "desk");
  });

  it("lets admin and desk edit the calendar", () => {
    assert.equal(staffRoleCanWriteCalendar("admin"), true);
    assert.equal(staffRoleCanWriteCalendar("desk"), true);
    assert.equal(staffRoleCanWriteCalendar("housekeeping"), false);
    assert.equal(calendarAccessForRole("housekeeping"), "read");
    assert.equal(calendarAccessForRole("desk"), "read_write");
    assert.equal(formatStaffRole("housekeeping"), "Housekeeping");
  });
});
