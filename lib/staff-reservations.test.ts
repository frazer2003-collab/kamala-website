import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { StaffBooking } from "./booking-requests";
import type { StaffRoomBlock } from "./room-blocks";
import {
  bookedDateFromTimestamp,
  buildReservationRows,
  classifyWebsiteLedgerStatus,
  countLedgerStatuses,
  filterReservationRows,
  looksLikeReservationCode,
  parseReservationsArriveFilter,
  parseReservationsDateMode,
  parseReservationsDateRange,
  parseReservationsFindScope,
  parseReservationsLedgerFilter,
  parseReservationsPayFilter,
  parseReservationsSort,
  reservationsFindSearchesAllDates,
  rowMatchesLedgerFilter,
  sortReservationRows,
} from "./staff-reservations";

function websiteBooking(
  partial: Partial<StaffBooking> & Pick<StaffBooking, "id" | "guest" | "arrivalDate" | "departureDate">,
): StaffBooking {
  return {
    databaseId: partial.databaseId ?? partial.id,
    id: partial.id,
    guest: partial.guest,
    room: partial.room ?? "Family GF",
    dates: `${partial.arrivalDate} - ${partial.departureDate}`,
    nights: 1,
    status: partial.status ?? "confirmed",
    requestedAt: "Recently",
    createdAt: partial.createdAt ?? "2026-07-01T04:00:00.000Z",
    note: "",
    contact: "g@example.com",
    phone: partial.phone ?? "",
    arrivalDate: partial.arrivalDate,
    departureDate: partial.departureDate,
    roomId: partial.roomId ?? "ground",
    estimatedTotal: partial.estimatedTotal ?? 1000,
    depositAmount: partial.depositAmount ?? 300,
    depositPaid: partial.depositPaid ?? true,
    bookingSource: partial.bookingSource ?? null,
    bankTransferClaimed: partial.bankTransferClaimed ?? false,
    stripePaymentIntentId: partial.stripePaymentIntentId ?? null,
    stayStatus: partial.stayStatus ?? "expected",
    stayEndReason: partial.stayEndReason ?? null,
    staffNote: "",
    roomUnitId: "roomUnitId" in partial ? (partial.roomUnitId ?? null) : "unit-1",
    roomNumber: "roomNumber" in partial ? (partial.roomNumber ?? null) : "116",
    bedSetup: null,
  };
}

function channelBlock(partial: {
  id: string;
  startDate: string;
  endDate: string;
  guestName?: string;
  channelLabel?: string | null;
  bookingSource?: StaffRoomBlock["bookingSource"];
  createdAt?: string | null;
}): StaffRoomBlock {
  return {
    id: partial.id.slice(0, 8).toUpperCase(),
    databaseId: partial.id,
    roomId: "ground",
    startDate: partial.startDate,
    endDate: partial.endDate,
    reason: "Reserved",
    staffNote: "",
    guestName: partial.guestName ?? "Bo",
    guestEmail: "",
    guestPhone: "",
    bookingSource: partial.bookingSource ?? "airbnb",
    channelLabel: partial.channelLabel ?? "Airbnb",
    roomUnitId: "unit-1",
    roomNumber: "116",
    createdAt: partial.createdAt ?? "2026-07-02T10:00:00.000Z",
  };
}

describe("buildReservationRows", () => {
  it("includes website and channel stays but not closures", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "b1",
          guest: "Ada",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-12",
        }),
      ],
      blocks: [
        channelBlock({
          id: "c1",
          startDate: "2026-08-05",
          endDate: "2026-08-07",
          guestName: "Bo",
        }),
        {
          id: "CLOSED01",
          databaseId: "closed-1",
          roomId: "ground",
          startDate: "2026-08-20",
          endDate: "2026-08-22",
          reason: "Maintenance",
          staffNote: "",
          guestName: "",
          guestEmail: "",
          guestPhone: "",
          bookingSource: null,
          channelLabel: null,
          roomUnitId: null,
          roomNumber: null,
          createdAt: "2026-07-15T00:00:00.000Z",
        },
      ],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-01",
    });

    assert.equal(rows.length, 2);
    assert.deepEqual(
      rows.map((row) => row.kind).sort(),
      ["channel", "website"],
    );
  });

  it("opens the stay month on the calendar, not the list From/To day", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "b1",
          databaseId: "booking-1",
          guest: "Ada",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-12",
        }),
      ],
      blocks: [
        channelBlock({
          id: "c1channel",
          startDate: "2026-08-09",
          endDate: "2026-08-13",
          guestName: "Bo",
        }),
      ],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-11",
      toIso: "2026-08-11",
      todayIso: "2026-08-11",
    });

    const website = rows.find((row) => row.kind === "website");
    const channel = rows.find((row) => row.kind === "channel");
    assert.equal(
      website?.href,
      "/staff/calendar?month=2026-08&booking=booking-1",
    );
    assert.equal(
      channel?.href,
      "/staff/calendar?month=2026-08&block=c1channel",
    );
  });

  it("derives checked-in status label from stay dates", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "in",
          guest: "In house",
          arrivalDate: "2026-08-01",
          departureDate: "2026-08-05",
          status: "confirmed",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-03",
    });
    assert.equal(rows[0]?.statusLabel, "Checked in");
  });

  it("includes stays that occupy a night in the range, including earlier arrivals", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "in-range",
          guest: "August arrival",
          arrivalDate: "2026-08-15",
          departureDate: "2026-09-05",
        }),
        websiteBooking({
          id: "overlap-only",
          guest: "July check-in",
          arrivalDate: "2026-07-28",
          departureDate: "2026-08-05",
        }),
      ],
      blocks: [
        channelBlock({
          id: "before",
          startDate: "2026-07-30",
          endDate: "2026-08-02",
          guestName: "Early channel",
        }),
        channelBlock({
          id: "in-range",
          startDate: "2026-08-20",
          endDate: "2026-08-22",
          guestName: "August channel",
        }),
      ],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-01",
    });

    assert.equal(rows.length, 4);
    assert.deepEqual(
      rows.map((row) => row.label).sort(),
      ["August arrival", "August channel", "Early channel", "July check-in"],
    );
  });

  it("marks a zero total as no charge and a channel stay as no price", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "free",
          guest: "Owner",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-12",
          estimatedTotal: 0,
          depositPaid: false,
        }),
      ],
      blocks: [
        channelBlock({
          id: "ota",
          startDate: "2026-08-04",
          endDate: "2026-08-06",
          guestName: "Ota",
        }),
      ],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-01",
    });

    const owner = rows.find((row) => row.id === "free");
    const ota = rows.find((row) => row.label === "Ota");
    assert.equal(owner?.payLabel, "No charge");
    assert.equal(owner?.nights, 2);
    assert.equal(ota?.payLabel, "No price");
    assert.equal(ota?.sublabel, "Family GF");
  });

  it("finds a stay by door number or guest name", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "door",
          guest: "Niran",
          phone: "0812345678",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-12",
          roomNumber: "115",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-01",
    });

    assert.equal(filterReservationRows(rows, { ledger: "all", query: "115" }).length, 1);
    assert.equal(filterReservationRows(rows, { ledger: "all", query: "niran" }).length, 1);
    assert.equal(filterReservationRows(rows, { ledger: "all", query: "0812" }).length, 1);
    assert.equal(filterReservationRows(rows, { ledger: "all", query: "door" }).length, 1);
    assert.equal(filterReservationRows(rows, { ledger: "all", query: "nobody" }).length, 0);
  });

  it("finds a stay by confirmation code", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "A1B2C3D4",
          databaseId: "a1b2c3d4-1111-2222-3333-444444444444",
          guest: "Code guest",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-12",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-01",
    });

    assert.equal(rows[0]?.code, "A1B2C3D4");
    assert.equal(
      filterReservationRows(rows, { ledger: "all", query: "a1b2c3d4" }).length,
      1,
    );
    assert.equal(
      filterReservationRows(rows, { ledger: "all", query: "#A1B2C3D4" }).length,
      1,
    );
    assert.equal(
      filterReservationRows(rows, {
        ledger: "all",
        query: "a1b2c3d4-1111-2222-3333-444444444444",
      }).length,
      1,
    );
  });

  it("classifies declined stays as cancelled or no-show", () => {
    assert.equal(
      classifyWebsiteLedgerStatus(
        websiteBooking({
          id: "c1",
          guest: "X",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-12",
          status: "declined",
          stayEndReason: "cancellation",
        }),
        "2026-08-01",
      ),
      "cancelled",
    );
    assert.equal(
      classifyWebsiteLedgerStatus(
        websiteBooking({
          id: "n1",
          guest: "Y",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-12",
          status: "declined",
          stayEndReason: "no-show",
        }),
        "2026-08-01",
      ),
      "no-show",
    );
  });
});

describe("filterReservationRows", () => {
  const rows = buildReservationRows({
    bookings: [
      websiteBooking({
        id: "paid",
        guest: "Paid",
        arrivalDate: "2026-08-10",
        departureDate: "2026-08-11",
        status: "confirmed",
      }),
      websiteBooking({
        id: "hold",
        guest: "Hold",
        arrivalDate: "2026-08-08",
        departureDate: "2026-08-09",
        status: "pending_payment",
        depositPaid: false,
        roomUnitId: null,
        roomNumber: null,
      }),
      websiteBooking({
        id: "gone",
        guest: "Gone",
        arrivalDate: "2026-08-03",
        departureDate: "2026-08-04",
        status: "declined",
        stayEndReason: "no-show",
      }),
    ],
    blocks: [
      channelBlock({
        id: "chan",
        startDate: "2026-08-12",
        endDate: "2026-08-13",
        guestName: "Chan",
        bookingSource: "airbnb",
      }),
    ],
    knownUnitIds: new Set(["unit-1"]),
    fromIso: "2026-08-01",
    toIso: "2026-08-31",
    todayIso: "2026-08-01",
  });

  it("counts ledger statuses", () => {
    const counts = countLedgerStatuses(rows);
    assert.equal(counts.all, 4);
    assert.equal(counts.pending, 1);
    assert.equal(counts["no-show"], 1);
    assert.equal(counts.upcoming, 2);
  });

  it("filters by ledger status and source", () => {
    const pending = filterReservationRows(rows, { ledger: "pending" });
    assert.equal(pending.length, 1);
    assert.equal(pending[0]?.id, "hold");

    const airbnb = filterReservationRows(rows, { ledger: "all", source: "airbnb" });
    assert.equal(airbnb.length, 1);
    assert.equal(airbnb[0]?.sourceLabel, "Airbnb");
  });

  it("sorts by booked date newest first by default", () => {
    const sorted = sortReservationRows(rows);
    // Channel block defaults to a later createdAt than website fixtures.
    assert.equal(sorted[0]?.id, "chan");
    assert.equal(parseReservationsSort(undefined), "booked");
    const byStay = sortReservationRows(rows, "stay", "asc");
    assert.equal(byStay[0]?.arrivalDate, "2026-08-03");
  });

  it("sorts same-day bookings by exact created time", () => {
    const sameDay = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "older",
          guest: "Older today",
          arrivalDate: "2026-08-20",
          departureDate: "2026-08-21",
          createdAt: "2026-08-01T02:00:00.000Z",
        }),
        websiteBooking({
          id: "newer",
          guest: "Newer today",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-11",
          createdAt: "2026-08-01T10:00:00.000Z",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-01",
    });
    const newestFirst = sortReservationRows(sameDay, "booked", "desc");
    assert.equal(newestFirst[0]?.id, "newer");
    assert.equal(newestFirst[1]?.id, "older");
    assert.equal(newestFirst[0]?.bookedAt, newestFirst[1]?.bookedAt);
  });

  it("keeps unknown booked dates last when sorting newest first", () => {
    const withMissing = [
      ...rows,
      {
        ...rows[0]!,
        id: "no-booked",
        label: "Unknown booked",
        bookedAt: null,
        bookedAtTime: null,
        bookedLabel: null,
      },
    ];
    const sorted = sortReservationRows(withMissing, "booked", "desc");
    assert.equal(sorted.at(-1)?.id, "no-booked");
  });

  it("filters by room and payment, and sorts by booked date", () => {
    const bookedRows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "early",
          guest: "Early book",
          arrivalDate: "2026-08-20",
          departureDate: "2026-08-21",
          createdAt: "2026-06-01T03:00:00.000Z",
        }),
        websiteBooking({
          id: "late",
          guest: "Late book",
          arrivalDate: "2026-08-10",
          departureDate: "2026-08-11",
          createdAt: "2026-07-15T03:00:00.000Z",
          room: "Superior",
          roomId: "courtyard",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-08-31",
      todayIso: "2026-08-01",
    });

    assert.equal(
      filterReservationRows(bookedRows, { ledger: "all", room: "Superior" }).length,
      1,
    );
    assert.equal(
      filterReservationRows(bookedRows, { ledger: "all", pay: "Paid" }).length,
      2,
    );
    assert.equal(
      filterReservationRows(bookedRows, {
        ledger: "all",
        arrive: "expected",
      }).length,
      2,
    );
    assert.equal(
      filterReservationRows(rows, { ledger: "all", arrive: "checked-in" }).length,
      0,
    );
    assert.equal(
      filterReservationRows(rows, { ledger: "all", needsRoom: true }).length,
      1,
    );
    const byBooked = sortReservationRows(bookedRows, "booked", "asc");
    assert.equal(byBooked[0]?.id, "early");
    assert.equal(byBooked[0]?.bookedAt, "2026-06-01");
    assert.ok(byBooked[0]?.bookedLabel);
  });
});

describe("parse reservation query values", () => {
  it("accepts ledger filter and date range", () => {
    assert.equal(parseReservationsLedgerFilter("no-show"), "no-show");
    assert.equal(parseReservationsLedgerFilter("nope"), "all");
    assert.equal(parseReservationsSort("booked"), "booked");
    assert.equal(parseReservationsPayFilter("Unpaid"), "Unpaid");
    assert.equal(parseReservationsDateMode("booked"), "booked");
    assert.equal(parseReservationsDateMode(undefined), "stay");
    assert.equal(parseReservationsArriveFilter("checked-in"), "checked-in");
    assert.equal(parseReservationsArriveFilter("nope"), "all");
    assert.equal(parseReservationsFindScope("all"), "all");
    assert.equal(looksLikeReservationCode("#A1B2C3D4"), true);
    assert.equal(looksLikeReservationCode("Niran"), false);
    assert.equal(reservationsFindSearchesAllDates("A1B2C3D4", "range"), true);
    assert.equal(reservationsFindSearchesAllDates("Niran", "range"), false);
    assert.equal(reservationsFindSearchesAllDates("Niran", "all"), true);
    assert.equal(bookedDateFromTimestamp("2026-07-01T17:30:00.000Z"), "2026-07-02");
    const range = parseReservationsDateRange({
      from: "2026-08-05",
      to: "2026-08-01",
    });
    assert.equal(range.fromIso, "2026-08-01");
    assert.equal(range.toIso, "2026-08-05");
  });

  it("filters by date booked instead of stay nights", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "booked-in-july",
          guest: "July booker",
          arrivalDate: "2026-09-10",
          departureDate: "2026-09-12",
          createdAt: "2026-07-15T03:00:00.000Z",
        }),
        websiteBooking({
          id: "stay-in-july",
          guest: "July stay",
          arrivalDate: "2026-07-10",
          departureDate: "2026-07-12",
          createdAt: "2026-06-01T03:00:00.000Z",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-07-01",
      toIso: "2026-07-31",
      todayIso: "2026-07-01",
      dateMode: "booked",
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.id, "booked-in-july");
  });

  it("keeps stays outside the range when Find searches all dates", () => {
    const rows = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "later",
          guest: "September stay",
          arrivalDate: "2026-09-10",
          departureDate: "2026-09-12",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-07-01",
      toIso: "2026-07-31",
      todayIso: "2026-07-01",
      ignoreDateRange: true,
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.label, "September stay");
  });

  it("matches upcoming for future active stays", () => {
    const row = buildReservationRows({
      bookings: [
        websiteBooking({
          id: "f1",
          guest: "Future",
          arrivalDate: "2026-09-01",
          departureDate: "2026-09-03",
          status: "confirmed",
        }),
      ],
      blocks: [],
      knownUnitIds: new Set(["unit-1"]),
      fromIso: "2026-08-01",
      toIso: "2026-09-30",
      todayIso: "2026-08-01",
    })[0]!;

    assert.equal(rowMatchesLedgerFilter(row, "upcoming", "2026-08-01"), true);
    assert.equal(rowMatchesLedgerFilter(row, "cancelled", "2026-08-01"), false);
  });
});
