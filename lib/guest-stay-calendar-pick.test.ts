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
      { arrival: "2027-01-15", departure: "", picking: "arrival" },
    );
  });

  it("does not auto-fill the next day after check-in", () => {
    const next = applyGuestStayDayClick(
      { arrival: "", departure: "", picking: "arrival" },
      "2027-02-03",
    );
    assert.equal(next.arrival, "2027-02-03");
    assert.equal(next.departure, "");
    assert.equal(next.picking, "arrival");
  });

  it("moves check-in when another date is pressed before check-out", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-03", departure: "", picking: "arrival" },
        "2027-02-08",
      ),
      { arrival: "2027-02-08", departure: "", picking: "arrival" },
    );
  });

  it("confirms check-in when the selected date is tapped again", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-03", departure: "", picking: "arrival" },
        "2027-02-03",
      ),
      { arrival: "2027-02-03", departure: "", picking: "departure" },
    );
  });

  it("sets check-out on a later click after check-in is confirmed", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-03", departure: "", picking: "departure" },
        "2027-02-06",
      ),
      { arrival: "2027-02-03", departure: "2027-02-06", picking: "departure" },
    );
  });

  it("returns to changing check-in when the selected check-in is tapped", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-03", departure: "", picking: "departure" },
        "2027-02-03",
      ),
      { arrival: "2027-02-03", departure: "", picking: "arrival" },
    );
  });

  it("restarts from an earlier day without filling the next day", () => {
    assert.deepEqual(
      applyGuestStayDayClick(
        { arrival: "2027-02-10", departure: "", picking: "departure" },
        "2027-02-08",
      ),
      { arrival: "2027-02-08", departure: "", picking: "arrival" },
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
