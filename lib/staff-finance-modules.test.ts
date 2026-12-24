import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DeskLaundryRecord } from "./desk-ops-data";
import {
  laundryRecordsInRange,
  propertyDateFromStoredInstant,
  summarizeExpensesFinance,
  summarizeLaundryFinance,
  summarizeTripsFinance,
} from "./staff-finance-modules";

function laundry(
  partial: Partial<DeskLaundryRecord> &
    Pick<DeskLaundryRecord, "id" | "recordedAt" | "priceSatang" | "status">,
): DeskLaundryRecord {
  return {
    name: "Slip",
    category: "laundry",
    grams: 1000,
    count: null,
    lines: [],
    staffNote: null,
    email: null,
    receivedAt: null,
    createdAt: partial.recordedAt,
    updatedAt: partial.recordedAt,
    ...partial,
  };
}

describe("staff finance module summaries", () => {
  it("maps a UTC laundry timestamp to the Bangkok calendar day", () => {
    assert.equal(
      propertyDateFromStoredInstant("2026-12-23T18:30:00.000Z"),
      "2026-12-24",
    );
    assert.equal(propertyDateFromStoredInstant("2026-12-24"), "2026-12-24");
  });

  it("keeps laundry slips whose recorded day falls in the Finance range", () => {
    const records = [
      laundry({
        id: "in",
        recordedAt: "2026-12-24T02:00:00.000Z",
        priceSatang: 15000,
        status: "paid",
      }),
      laundry({
        id: "out",
        recordedAt: "2026-12-20T02:00:00.000Z",
        priceSatang: 9000,
        status: "unpaid",
      }),
    ];
    const inRange = laundryRecordsInRange(records, "2026-12-24", "2026-12-24");
    assert.deepEqual(
      inRange.map((row) => row.id),
      ["in"],
    );
  });

  it("sums stored laundry prices and splits unpaid from paid", () => {
    const summary = summarizeLaundryFinance([
      { priceSatang: 15000, status: "paid" },
      { priceSatang: 8000, status: "unpaid" },
      { priceSatang: 2000, status: "unpaid" },
    ]);
    assert.deepEqual(summary, {
      count: 3,
      totalSatang: 25000,
      paidCount: 1,
      paidSatang: 15000,
      unpaidCount: 2,
      unpaidSatang: 10000,
    });
  });

  it("sums stored trip amounts and uses unpaid or paid status", () => {
    const summary = summarizeTripsFinance([
      { amountSatang: 120000, paymentStatus: "cash", paidStatus: "paid" },
      { amountSatang: 50000, paymentStatus: "unpaid", paidStatus: "unpaid" },
      { amountSatang: 30000, paymentStatus: "qr", paidStatus: "paid" },
    ]);
    assert.deepEqual(summary, {
      count: 3,
      totalSatang: 200000,
      paidCount: 2,
      paidSatang: 150000,
      unpaidCount: 1,
      unpaidSatang: 50000,
    });
  });

  it("uses the Expenses page range total without inventing a second figure", () => {
    assert.deepEqual(
      summarizeExpensesFinance({
        count: 4,
        totalSatang: 87500,
        truncated: false,
      }),
      { count: 4, totalSatang: 87500, truncated: false },
    );
  });
});
