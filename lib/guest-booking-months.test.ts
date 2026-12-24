import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  guestBookingMonthIsOpen,
  initialOpenGuestBookingMonths,
  listOpenGuestBookingMonths,
  normalizeGuestBookingMonths,
  resolveGuestOpenBookingMonths,
  stayUsesOnlyOpenGuestBookingMonths,
  toggleGuestOpenBookingMonth,
} from "./guest-booking-months";

const INITIAL_OPEN = [
  "2026-12",
  "2027-01",
  "2027-02",
  "2027-03",
  "2027-04",
];

describe("guest booking months", () => {
  it("treats missing or invalid stored values as no months", () => {
    assert.deepEqual(normalizeGuestBookingMonths(null), []);
    assert.deepEqual(normalizeGuestBookingMonths("2027-03"), []);
    assert.deepEqual(
      normalizeGuestBookingMonths(["2027-03", "nope", "2027-03", "2027-13"]),
      ["2027-03"],
    );
  });

  it("starts with months through April 2027 open and later months closed", () => {
    const openMonths = initialOpenGuestBookingMonths("2026-12-25");
    assert.deepEqual(openMonths, INITIAL_OPEN);
    const open = listOpenGuestBookingMonths("2026-12-25", openMonths);
    assert.deepEqual(
      open.map((entry) => `${entry.year}-${String(entry.month).padStart(2, "0")}`),
      INITIAL_OPEN,
    );
    assert.equal(
      guestBookingMonthIsOpen({ year: 2027, month: 5 }, "2026-12-25", openMonths),
      false,
    );
    assert.equal(
      guestBookingMonthIsOpen({ year: 2030, month: 12 }, "2026-12-25", openMonths),
      false,
    );
  });

  it("keeps staff-closed months closed when applying the April 2027 start", () => {
    assert.deepEqual(
      initialOpenGuestBookingMonths("2026-12-25", ["2027-03", "2027-12"]),
      ["2026-12", "2027-01", "2027-02", "2027-04"],
    );
  });

  it("uses stored open months after the one-time seed", () => {
    assert.deepEqual(
      resolveGuestOpenBookingMonths({
        todayIso: "2026-12-25",
        storedOpenMonths: ["2027-05"],
        storedClosedMonths: ["2027-12"],
        ready: true,
      }),
      ["2027-05"],
    );
    assert.deepEqual(
      resolveGuestOpenBookingMonths({
        todayIso: "2026-12-25",
        storedOpenMonths: [],
        storedClosedMonths: ["2027-12"],
        ready: false,
      }),
      INITIAL_OPEN,
    );
  });

  it("hides a closed month from the guest list", () => {
    const openMonths = INITIAL_OPEN.filter((key) => key !== "2027-03");
    assert.equal(
      guestBookingMonthIsOpen({ year: 2027, month: 3 }, "2026-12-25", openMonths),
      false,
    );
    assert.equal(
      guestBookingMonthIsOpen({ year: 2027, month: 4 }, "2026-12-25", openMonths),
      true,
    );
    assert.deepEqual(
      listOpenGuestBookingMonths("2026-12-25", openMonths).map(
        (entry) => `${entry.year}-${entry.month}`,
      ),
      ["2026-12", "2027-1", "2027-2", "2027-4"],
    );
  });

  it("rejects a stay whose nights fall in a closed month", () => {
    const openMonths = INITIAL_OPEN.filter((key) => key !== "2027-03");
    assert.equal(
      stayUsesOnlyOpenGuestBookingMonths("2027-03-30", "2027-04-02", openMonths),
      false,
    );
    assert.equal(
      stayUsesOnlyOpenGuestBookingMonths("2027-04-30", "2027-05-02", INITIAL_OPEN),
      false,
    );
    assert.equal(
      stayUsesOnlyOpenGuestBookingMonths("2027-02-27", "2027-03-01", INITIAL_OPEN),
      true,
    );
    assert.equal(
      stayUsesOnlyOpenGuestBookingMonths("2027-03-30", "2027-04-02", []),
      false,
    );
  });

  it("opens and closes a month without dropping other open months", () => {
    assert.deepEqual(
      toggleGuestOpenBookingMonth(["2027-03"], "2027-04", true),
      ["2027-03", "2027-04"],
    );
    assert.deepEqual(
      toggleGuestOpenBookingMonth(["2027-03", "2027-04"], "2027-03", false),
      ["2027-04"],
    );
  });
});
