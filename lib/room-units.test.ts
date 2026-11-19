import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SAMPLE_ROOM_UNITS,
  applyDefaultRoomIds,
  getFreeDoorOptionsForAssign,
  getPrimaryRoomIdForUnit,
  getTimelineDoorUnits,
  getTimelineUnitsForRoomType,
  getTypeUnitIdSet,
  getUnitsForRoomType,
  hasAssignableUnitForStay,
  occupancyFromBooking,
  sellableDoorCount,
  withSellableDoorCounts,
} from "@/lib/room-units";

describe("sellableDoorCount", () => {
  it("caps Deluxe at three doors when available_count still says four", () => {
    assert.equal(
      sellableDoorCount({ id: "garden", availableCount: 4 }, SAMPLE_ROOM_UNITS),
      3,
    );
  });

  it("still allows soft-holding a door below the chart", () => {
    assert.equal(
      sellableDoorCount({ id: "garden", availableCount: 2 }, SAMPLE_ROOM_UNITS),
      2,
    );
  });

  it("keeps October house capacity at 279 with a stale Deluxe count", () => {
    const rooms = withSellableDoorCounts(
      [
        { id: "courtyard", availableCount: 4 },
        { id: "garden", availableCount: 4 },
        { id: "loft", availableCount: 1 },
        { id: "ground", availableCount: 1 },
      ],
      SAMPLE_ROOM_UNITS,
    );
    const doors = rooms.reduce((sum, room) => sum + room.availableCount, 0);
    assert.equal(doors, 9);
    assert.equal(doors * 31, 279);
  });
});

describe("getTimelineUnitsForRoomType", () => {
  it("assigns door 114 to Family only", () => {
    const garden = getUnitsForRoomType(SAMPLE_ROOM_UNITS, "garden").map((unit) => unit.number);
    const loft = getUnitsForRoomType(SAMPLE_ROOM_UNITS, "loft").map((unit) => unit.number);

    assert.deepEqual(garden, ["112", "117", "119"]);
    assert.deepEqual(loft, ["114"]);
  });

  it("shows the same units on the timeline as assignment", () => {
    const garden = getTimelineUnitsForRoomType(SAMPLE_ROOM_UNITS, "garden").map(
      (unit) => unit.number,
    );
    const loft = getTimelineUnitsForRoomType(SAMPLE_ROOM_UNITS, "loft").map(
      (unit) => unit.number,
    );

    assert.deepEqual(garden, getUnitsForRoomType(SAMPLE_ROOM_UNITS, "garden").map((unit) => unit.number));
    assert.deepEqual(loft, getUnitsForRoomType(SAMPLE_ROOM_UNITS, "loft").map((unit) => unit.number));
  });

  it("does not expose the retired Triple room type", () => {
    assert.deepEqual(getUnitsForRoomType(SAMPLE_ROOM_UNITS, "veranda"), []);
    assert.deepEqual(getTimelineUnitsForRoomType(SAMPLE_ROOM_UNITS, "veranda"), []);
  });

  it("leaves Superior and Family Ground Floor rows unchanged", () => {
    assert.deepEqual(
      getTimelineUnitsForRoomType(SAMPLE_ROOM_UNITS, "courtyard").map((unit) => unit.number),
      getUnitsForRoomType(SAMPLE_ROOM_UNITS, "courtyard").map((unit) => unit.number),
    );
    assert.deepEqual(
      getTimelineUnitsForRoomType(SAMPLE_ROOM_UNITS, "ground").map((unit) => unit.number),
      getUnitsForRoomType(SAMPLE_ROOM_UNITS, "ground").map((unit) => unit.number),
    );
  });
});

describe("getTimelineDoorUnits", () => {
  it("lists every door once in property walk order", () => {
    const doors = getTimelineDoorUnits(SAMPLE_ROOM_UNITS).map((unit) => unit.number);
    assert.deepEqual(doors, ["116", "113", "120", "115", "118", "112", "117", "119", "114"]);
  });

  it("orders unknown doors Twin → Double → Deluxe → Family after the chart", () => {
    const units = [
      { id: "u1", number: "201", sortOrder: 1, roomIds: ["family"] },
      { id: "u2", number: "101", sortOrder: 2, roomIds: ["deluxe"] },
      { id: "u3", number: "50", sortOrder: 3, roomIds: ["twin"] },
      { id: "u4", number: "75", sortOrder: 4, roomIds: ["double"] },
      { id: "u5", number: "116", sortOrder: 5, roomIds: ["ground"] },
    ];
    const shortNames = new Map([
      ["twin", "Twin"],
      ["double", "Double"],
      ["deluxe", "Deluxe"],
      ["family", "Family"],
      ["ground", "Family GF"],
    ]);
    assert.deepEqual(
      getTimelineDoorUnits(units, shortNames).map((unit) => unit.number),
      ["116", "50", "75", "101", "201"],
    );
  });

  it("uses the first linked room type for day-panel links", () => {
    const unit114 = SAMPLE_ROOM_UNITS.find((unit) => unit.number === "114");
    assert.ok(unit114);
    assert.equal(getPrimaryRoomIdForUnit(unit114), "loft");
  });
});

describe("applyDefaultRoomIds", () => {
  it("restores Family on door 114 when the DB still only links Deluxe", () => {
    const [unit114] = applyDefaultRoomIds([
      {
        id: "unit-114",
        number: "114",
        sortOrder: 50,
        roomIds: ["garden"],
      },
    ]);

    assert.deepEqual(unit114.roomIds, ["loft"]);
    assert.deepEqual(
      getUnitsForRoomType([unit114], "loft").map((unit) => unit.number),
      ["114"],
    );
    assert.deepEqual(getTypeUnitIdSet([unit114], "loft"), new Set(["unit-114"]));
  });
});

describe("hasAssignableUnitForStay", () => {
  it("blocks Family when door 114 is taken by any stay on that door", () => {
    const units = SAMPLE_ROOM_UNITS;
    const unit114 = units.find((unit) => unit.number === "114");
    assert.ok(unit114);

    const occupancies = [
      occupancyFromBooking({
        databaseId: "other-type",
        roomUnitId: unit114.id,
        arrivalDate: "2026-08-10",
        departureDate: "2026-08-12",
        guest: "Deluxe guest",
      }),
    ];

    assert.equal(
      hasAssignableUnitForStay({
        units,
        roomId: "loft",
        arrivalDate: "2026-08-10",
        departureDate: "2026-08-11",
        occupancies,
      }),
      false,
    );
  });
});

describe("getFreeDoorOptionsForAssign", () => {
  it("lists free doors across types so park-and-swap can cross Family GF and Superior", () => {
    const unit116 = SAMPLE_ROOM_UNITS.find((unit) => unit.number === "116");
    const unit120 = SAMPLE_ROOM_UNITS.find((unit) => unit.number === "120");
    assert.ok(unit116);
    assert.ok(unit120);

    const shortNames = new Map([
      ["courtyard", "Superior"],
      ["ground", "Family GF"],
      ["garden", "Deluxe"],
      ["loft", "Family"],
    ]);

    const options = getFreeDoorOptionsForAssign({
      units: SAMPLE_ROOM_UNITS,
      arrivalDate: "2026-12-03",
      departureDate: "2026-12-05",
      excludeId: "family-stay",
      occupancies: [
        occupancyFromBooking({
          databaseId: "family-stay",
          roomUnitId: null,
          arrivalDate: "2026-12-03",
          departureDate: "2026-12-05",
          guest: "Jun",
        }),
        occupancyFromBooking({
          databaseId: "superior-stay",
          roomUnitId: null,
          arrivalDate: "2026-12-03",
          departureDate: "2026-12-05",
          guest: "Superior guest",
        }),
      ],
      roomShortNameById: shortNames,
    });

    const labels = options.map((option) => option.label);
    assert.ok(labels.includes("#116 Family GF"));
    assert.ok(labels.includes("#120 Superior"));
    assert.equal(options.length, SAMPLE_ROOM_UNITS.length);
  });
});
