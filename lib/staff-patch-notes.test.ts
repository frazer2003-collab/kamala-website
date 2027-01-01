import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatStaffPatchDate,
  getLatestStaffPatchNote,
  STAFF_PATCH_NOTES,
} from "./staff-patch-notes";

describe("staff patch notes", () => {
  it("keeps newest notes first and exposes a Home summary", () => {
    assert.ok(STAFF_PATCH_NOTES.length > 0);
    const latest = getLatestStaffPatchNote();
    assert.equal(latest, STAFF_PATCH_NOTES[0]);
    assert.equal(latest?.id, "2027-01-01-remaining-translations");
    assert.equal(STAFF_PATCH_NOTES[1]?.id, "2026-12-25-edit-request-values");
    assert.equal(STAFF_PATCH_NOTES[2]?.id, "2026-12-25-laundry-row-click");
    assert.equal(STAFF_PATCH_NOTES[3]?.id, "2026-12-25-settings-users");
    assert.equal(STAFF_PATCH_NOTES[4]?.id, "2026-12-25-reservations-email-slip");
    assert.equal(STAFF_PATCH_NOTES[5]?.id, "2026-12-25-availability-four-years");
    assert.equal(STAFF_PATCH_NOTES[6]?.id, "2026-12-24-reservations-preview-slip");
    assert.equal(STAFF_PATCH_NOTES[7]?.id, "2026-12-24-expenses-under-desk");
    assert.equal(STAFF_PATCH_NOTES[8]?.id, "2026-12-24-laundry-paid-delete");
    assert.equal(STAFF_PATCH_NOTES[9]?.id, "2026-12-24-guest-codes");
    assert.equal(STAFF_PATCH_NOTES[10]?.id, "2026-12-24-editable-desk-records");
    assert.equal(STAFF_PATCH_NOTES[11]?.id, "2026-12-24-availability-months");
    assert.equal(STAFF_PATCH_NOTES[12]?.id, "2026-12-24-reservations-open-calendar");
    assert.equal(STAFF_PATCH_NOTES[13]?.id, "2026-12-24-finance-module-summaries");
    assert.equal(STAFF_PATCH_NOTES[14]?.id, "2026-12-24-staff-home-guest-logo");
    assert.ok(latest?.summary);
    assert.ok((latest?.changes.length ?? 0) > 0);
    for (const note of STAFF_PATCH_NOTES) {
      assert.ok(note.image.src.startsWith("/staff/patch-notes/"));
      assert.ok(note.image.alt.length > 0);
    }
  });

  it("formats patch dates for staff", () => {
    assert.match(formatStaffPatchDate("2026-11-04"), /Nov/);
  });
});
