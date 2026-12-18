import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPageScrollLock } from "./page-scroll-lock";

describe("createPageScrollLock", () => {
  it("keeps the page locked until the last caller unlocks", () => {
    const body = { style: { overflow: "" } };
    const lockPageScroll = createPageScrollLock(body);

    const unlockCalendar = lockPageScroll();
    const unlockSearch = lockPageScroll();
    unlockCalendar();

    assert.equal(body.style.overflow, "hidden");

    unlockSearch();
    assert.equal(body.style.overflow, "");
  });

  it("does not restore a hidden value captured from an earlier lock", () => {
    const body = { style: { overflow: "" } };
    const lockPageScroll = createPageScrollLock(body);

    const unlockOpening = lockPageScroll();
    const unlockCalendar = lockPageScroll();
    unlockOpening();
    unlockCalendar();
    const unlockAgain = lockPageScroll();

    assert.equal(body.style.overflow, "hidden");
    unlockAgain();
    assert.equal(body.style.overflow, "");
  });
});
