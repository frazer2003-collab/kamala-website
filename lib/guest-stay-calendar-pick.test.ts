import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyGuestStayDayClick,
  guestStayPickIsComplete,
} from "./guest-stay-calendar-pick";

describe("applyGuestStayDayClick", () => {
  it("sets only check-in on the first click and leaves check-out empty", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-01-10", departure: "2027-01-11", picking: "arrival" },
        "2027-01-15",
      ),
      { arrival: "2027-01-15", departure: "", picking: "departure" },
    );
  });

  it("does not auto-fill the next day after check-in", () => {
    const next = applyGuestStayDayClick(
      { arrival: "", departure: "", picking: "arrival" },
      "2027-02-03",
    );
    assert.equal(next.arrival, "2027-02-03");
    assert.equal(next.departure, "");
  });

  it("sets check-out on a later click after check-in", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-03", departure: "", picking: "departure" },
        "2027-02-06",
      ),
      { arrival: "2027-02-03", departure: "2027-02-06", picking: "departure" },
    );
  });

  it("keeps check-out after check-in when the same day is tapped again", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-03", departure: "", picking: "departure" },
        "2027-02-03",
      ),
      { arrival: "2027-02-03", departure: "", picking: "departure" },
    );
  });

  it("restarts from an earlier day without filling the next day", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-10", departure: "", picking: "departure" },
        "2027-02-08",
      ),
      { arrival: "2027-02-08", departure: "", picking: "departure" },
    );
  });
});

describe("guestStayPickIsComplete", () => {
  it("requires check-out after check-in", () => {
    assert.equal(guestStayPickIsComplete("2027-02-03", ""), false);
    assert.equal(guestStayPickIsComplete("2027-02-03", "2027-02-03"), false);
    assert.equal(guestStayPickIsComplete("2027-02-03", "2027-02-04"), true);
  });
});
