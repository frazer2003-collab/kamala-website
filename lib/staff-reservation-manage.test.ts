import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseStaffReservationsReturnTo,
  reservationsManageHrefFromReturnTo,
} from "./staff-reservation-manage";

describe("parseStaffReservationsReturnTo", () => {
  it("keeps a reservations list URL", () => {
    assert.equal(
      parseStaffReservationsReturnTo(
        "/staff/reservations?from=2026-12-01&to=2026-12-31&open=abc",
      ),
      "/staff/reservations?from=2026-12-01&to=2026-12-31&open=abc",
    );
  });

  it("rejects calendar and off-site redirects", () => {
    assert.equal(parseStaffReservationsReturnTo("/staff/calendar?month=2026-12"), null);
    assert.equal(parseStaffReservationsReturnTo("https://evil.example/staff/reservations"), null);
    assert.equal(parseStaffReservationsReturnTo("//evil.example/staff/reservations"), null);
    assert.equal(parseStaffReservationsReturnTo("/staff/reservations/../calendar"), null);
  });
});

describe("reservationsManageHrefFromReturnTo", () => {
  it("drops open after save and keeps the find filters", () => {
    assert.equal(
      reservationsManageHrefFromReturnTo(
        "/staff/reservations?from=2026-12-01&to=2026-12-31&q=Ann&open=abc",
        { extras: { saved: "1" } },
      ),
      "/staff/reservations?from=2026-12-01&to=2026-12-31&q=Ann&saved=1",
    );
  });

  it("keeps open when a save error should reopen the same reservation", () => {
    assert.equal(
      reservationsManageHrefFromReturnTo(
        "/staff/reservations?from=2026-12-01&to=2026-12-31&open=abc",
        { open: "abc", extras: { error: "invalid-name" } },
      ),
      "/staff/reservations?from=2026-12-01&to=2026-12-31&open=abc&error=invalid-name",
    );
  });
});
