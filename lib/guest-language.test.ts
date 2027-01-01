import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildAtmosphereHeadline } from "./home-hero-copy";
import { resolveExplicitGuestLocale } from "./guest-locale";
import { guestRoomDisplay } from "./guest-room-copy";
import { guestCopy } from "./guest-site-copy";
import { rooms } from "./content";

describe("guest language choice", () => {
  it("treats a query or cookie as an explicit choice and ignores a missing one", () => {
    assert.equal(resolveExplicitGuestLocale("th", null), "th");
    assert.equal(resolveExplicitGuestLocale("en", "th"), "en");
    assert.equal(resolveExplicitGuestLocale(undefined, "th"), "th");
    assert.equal(resolveExplicitGuestLocale("fr", null), null);
    assert.equal(resolveExplicitGuestLocale(null, null), null);
  });

  it("switches known homepage copy and room names", () => {
    assert.notEqual(guestCopy("en", "checkIn"), guestCopy("th", "checkIn"));
    assert.equal(guestCopy("th", "bookNow"), "จองเลย");

    const headline = buildAtmosphereHeadline("Chiang Mai", "Kamala", "Thae Phae Gate", "th");
    assert.match(headline, /เชียงใหม่/);
    assert.equal(
      buildAtmosphereHeadline("Chiang Mai", "Kamala", "Thae Phae Gate"),
      buildAtmosphereHeadline("Chiang Mai", "Kamala", "Thae Phae Gate", "en"),
    );

    const room = rooms.find((entry) => entry.id === "courtyard");
    assert.ok(room);
    assert.notEqual(guestRoomDisplay(room, "th").name, room.name);
    assert.equal(guestRoomDisplay(room, "en").name, room.name);
    assert.notEqual(guestRoomDisplay(room, "th").summary, room.summary);
  });
});
