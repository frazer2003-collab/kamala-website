import assert from "node:assert/strict";
import test from "node:test";
import {
  guestCalendarNightView,
  guestCalendarStatusHint,
} from "./guest-calendar-day";

const fullHint = "Dates marked Full have no rooms left that night.";
const departureHint = "Check-out can land on a Full morning.";

test("a future day stays pending until its night status is known", () => {
  assert.deepEqual(
    guestCalendarNightView({
      inCurrentMonth: true,
      past: false,
      night: undefined,
      loadStatus: "loading",
    }),
    { pending: true, full: false },
  );
});

test("a known full night stays full while a later month is still loading", () => {
  assert.deepEqual(
    guestCalendarNightView({
      inCurrentMonth: true,
      past: false,
      night: "full",
      loadStatus: "loading",
    }),
    { pending: false, full: true },
  );
});

test("an open night is not pending and not full once it is known", () => {
  assert.deepEqual(
    guestCalendarNightView({
      inCurrentMonth: true,
      past: false,
      night: "open",
      loadStatus: "ok",
    }),
    { pending: false, full: false },
  );
});

test("past days and days outside the month are not treated as loading", () => {
  assert.equal(
    guestCalendarNightView({
      inCurrentMonth: true,
      past: true,
      night: undefined,
      loadStatus: "loading",
    }).pending,
    false,
  );
  assert.equal(
    guestCalendarNightView({
      inCurrentMonth: false,
      past: false,
      night: undefined,
      loadStatus: "loading",
    }).pending,
    false,
  );
});

test("the hint says availability is still loading, then names full nights", () => {
  assert.equal(
    guestCalendarStatusHint({
      statusNote: null,
      loadStatus: "loading",
      picking: "arrival",
      fullHint,
      departureHint,
    }),
    "Checking which nights are full…",
  );
  assert.equal(
    guestCalendarStatusHint({
      statusNote: null,
      loadStatus: "ok",
      picking: "arrival",
      fullHint,
      departureHint,
    }),
    fullHint,
  );
});

test("the hint asks for a month before any nights are checked", () => {
  assert.equal(
    guestCalendarStatusHint({
      statusNote: null,
      loadStatus: "idle",
      picking: "arrival",
      fullHint,
      departureHint,
    }),
    "Pick a month to see which nights are open.",
  );
});

test("a click note wins over the loading hint", () => {
  assert.equal(
    guestCalendarStatusHint({
      statusNote: "That night is fully booked — try another date.",
      loadStatus: "loading",
      picking: "arrival",
      fullHint,
      departureHint,
    }),
    "That night is fully booked — try another date.",
  );
});
