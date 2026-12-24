import assert from "node:assert/strict";
import test from "node:test";
import {
  guestCalendarMonthIsSelectable,
  guestCalendarMonthWindow,
  guestCalendarYearBounds,
  listGuestCalendarMonths,
  listGuestCalendarYearMonths,
  listGuestCalendarYears,
} from "./guest-calendar-month";

test("month-first window covers only the chosen month", () => {
  const window = guestCalendarMonthWindow({
    year: 2027,
    month: 1,
    todayIso: "2026-12-24",
    includeNextMonth: false,
  });

  assert.equal(window.from, "2027-01-01");
  assert.equal(window.to, "2027-01-31");
});

test("the current month starts from today, not the first of the month", () => {
  const window = guestCalendarMonthWindow({
    year: 2026,
    month: 12,
    todayIso: "2026-12-24",
    includeNextMonth: false,
  });

  assert.equal(window.from, "2026-12-24");
  assert.equal(window.to, "2026-12-31");
});

test("stay-change still loads the following month with the visible one", () => {
  const window = guestCalendarMonthWindow({
    year: 2026,
    month: 12,
    todayIso: "2026-12-24",
    includeNextMonth: true,
  });

  assert.equal(window.from, "2026-12-24");
  assert.equal(window.to, "2027-01-31");
});

test("the month list runs from this month through December of the year four years ahead", () => {
  const months = listGuestCalendarMonths("2026-12-24");

  assert.deepEqual(months[0], { year: 2026, month: 12 });
  assert.deepEqual(months.at(-1), { year: 2030, month: 12 });
  assert.equal(months.length, 49);
  assert.equal(
    months.some((entry) => entry.year === 2026 && entry.month === 11),
    false,
  );
});

test("a year grid always lists all twelve months", () => {
  assert.deepEqual(
    listGuestCalendarYearMonths(2027).map((entry) => entry.month),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  );
  assert.equal(
    listGuestCalendarYearMonths(2027).every((entry) => entry.year === 2027),
    true,
  );
});

test("guests can open this year through four years ahead from the month picker", () => {
  assert.deepEqual(guestCalendarYearBounds("2026-12-24"), {
    minYear: 2026,
    maxYear: 2030,
  });
  assert.deepEqual(guestCalendarYearBounds("2026-01-10"), {
    minYear: 2026,
    maxYear: 2030,
  });
  assert.deepEqual(listGuestCalendarYears("2026-12-24"), [
    2026, 2027, 2028, 2029, 2030,
  ]);
});

test("only months that overlap the booking window can be chosen", () => {
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2026, month: 11 }, "2026-12-24"),
    false,
  );
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2026, month: 12 }, "2026-12-24"),
    true,
  );
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2027, month: 3 }, "2026-12-24"),
    true,
  );
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2027, month: 4 }, "2026-12-24"),
    true,
  );
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2027, month: 12 }, "2026-12-24"),
    true,
  );
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2028, month: 1 }, "2026-12-24"),
    true,
  );
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2030, month: 12 }, "2026-12-24"),
    true,
  );
  assert.equal(
    guestCalendarMonthIsSelectable({ year: 2031, month: 1 }, "2026-12-24"),
    false,
  );
});
