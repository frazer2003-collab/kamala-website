import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  guestBookingMonthIsOpen,
  listOpenGuestBookingMonths,
  normalizeGuestClosedBookingMonths,
  stayUsesOnlyOpenGuestBookingMonths,
  toggleGuestClosedBookingMonth,
} from "./guest-booking-months";

describe("guest booking months", () => {
  it("treats missing or invalid stored values as no closed months", () => {
    assert.deepEqual(normalizeGuestClosedBookingMonths(null), []);
    assert.deepEqual(normalizeGuestClosedBookingMonths("2027-03"), []);
    assert.deepEqual(
      normalizeGuestClosedBookingMonths(["2027-03", "nope", "2027-03", "2027-13"]),
      ["2027-03"],
    );
  });

  it("keeps every horizon month open until staff close one", () => {
    const open = listOpenGuestBookingMonths("2026-12-24", []);
    assert.equal(open.length, 13);
    assert.deepEqual(open[0], { year: 2026, month: 12 });
    assert.deepEqual(open.at(-1), { year: 2027, month: 12 });
  });

  it("hides a closed month from the guest list", () => {
    assert.equal(
      guestBookingMonthIsOpen({ year: 2027, month: 3 }, "2026-12-24", ["2027-03"]),
      false,
    );
    assert.equal(
      guestBookingMonthIsOpen({ year: 2027, month: 4 }, "2026-12-24", ["2027-03"]),
      true,
    );
    assert.deepEqual(
      listOpenGuestBookingMonths("2026-12-24", ["2027-03"]).map(
        (entry) => `${entry.year}-${entry.month}`,
      ),
      [
        "2026-12",
        "2027-1",
        "2027-2",
        "2027-4",
        "2027-5",
        "2027-6",
        "2027-7",
        "2027-8",
        "2027-9",
        "2027-10",
        "2027-11",
        "2027-12",
      ],
    );
  });

  it("rejects a stay whose nights fall in a closed month", () => {
    assert.equal(
      stayUsesOnlyOpenGuestBookingMonths("2027-03-30", "2027-04-02", ["2027-03"]),
      false,
    );
    assert.equal(
      stayUsesOnlyOpenGuestBookingMonths("2027-03-30", "2027-04-02", ["2027-04"]),
      false,
    );
    assert.equal(
      stayUsesOnlyOpenGuestBookingMonths("2027-02-27", "2027-03-01", ["2027-03"]),
      true,
    );
  });

  it("opens and closes a month without dropping other closed months", () => {
    assert.deepEqual(
      toggleGuestClosedBookingMonth(["2027-03"], "2027-04", false),
      ["2027-03", "2027-04"],
    );
    assert.deepEqual(
      toggleGuestClosedBookingMonth(["2027-03", "2027-04"], "2027-03", true),
      ["2027-04"],
    );
  });
});
