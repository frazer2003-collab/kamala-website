import assert from "node:assert/strict";
import test from "node:test";
import {
  guestCalendarMonthWindow,
  listGuestCalendarMonths,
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

test("the month list runs from this month through the booking horizon", () => {
  const months = listGuestCalendarMonths("2026-12-24");

  assert.deepEqual(months[0], { year: 2026, month: 12 });
  assert.ok(months.length >= 3);
  assert.ok(months.length <= 5);
  assert.equal(
    months.some((entry) => entry.year === 2026 && entry.month === 11),
    false,
  );
});
