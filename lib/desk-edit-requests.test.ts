import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  deskCanCancelEditRequest,
  deskEditChangeRows,
  pendingDeskEditForRecord,
} from "./desk-edit-requests";
import {
  mockListPendingDeskEditRequests,
  mockResolveDeskEditRequest,
  mockUpsertDeskEditRequest,
} from "./desk-local-mock";

describe("desk edit requests", () => {
  it("overwrites a pending request for the same record", () => {
    mockUpsertDeskEditRequest({
      recordKind: "expense",
      recordId: "mock-expense-1",
      recordLabel: "Laundry detergent",
      previous: {
        name: "Laundry detergent",
        amountSatang: 45000,
        staffNote: "Makro",
        expenseDate: "2026-12-24",
      },
      proposed: {
        name: "Soap",
        amountSatang: 1000,
        staffNote: null,
        expenseDate: "2026-12-24",
      },
      requestedBy: "desk",
    });
    mockUpsertDeskEditRequest({
      recordKind: "expense",
      recordId: "mock-expense-1",
      recordLabel: "Laundry detergent",
      previous: {
        name: "Laundry detergent",
        amountSatang: 45000,
        staffNote: "Makro",
        expenseDate: "2026-12-24",
      },
      proposed: {
        name: "Laundry soap",
        amountSatang: 52000,
        staffNote: "Corrected receipt",
        expenseDate: "2026-12-24",
      },
      requestedBy: "desk",
    });
    const pending = mockListPendingDeskEditRequests().filter(
      (request) => request.recordId === "mock-expense-1",
    );
    assert.equal(pending.length, 1);
    assert.equal(
      (pending[0]?.proposed as { name: string }).name,
      "Laundry soap",
    );
    assert.equal(
      (pending[0]?.previous as { name: string } | null)?.name,
      "Laundry detergent",
    );
    assert.equal(
      pendingDeskEditForRecord(pending, "expense", "mock-expense-1")?.requestedBy,
      "desk",
    );
  });

  it("shows old and new values for laundry, trip, and expense requests", () => {
    const laundryRows = deskEditChangeRows({
      recordKind: "laundry",
      previous: {
        name: "Room 4 guest wash",
        category: "laundry",
        grams: 2500,
        count: null,
        lines: [],
        staffNote: "Guest asked for same-day",
        status: "unpaid",
        priceSatang: 18000,
      },
      proposed: {
        name: "Room 4 wash",
        category: "laundry",
        grams: 2500,
        count: null,
        lines: [],
        staffNote: "Guest asked for same-day",
        status: "unpaid",
        priceSatang: 20000,
      },
    });
    assert.equal(
      laundryRows.find((row) => row.label === "Name")?.oldValue,
      "Room 4 guest wash",
    );
    assert.equal(
      laundryRows.find((row) => row.label === "Name")?.newValue,
      "Room 4 wash",
    );
    assert.equal(
      laundryRows.find((row) => row.label === "Price")?.oldValue,
      "฿180.00",
    );
    assert.equal(
      laundryRows.find((row) => row.label === "Price")?.newValue,
      "฿200.00",
    );

    const tripRows = deskEditChangeRows({
      recordKind: "trip",
      previous: {
        name: "Doi Suthep morning",
        amountSatang: 150000,
        guests: 2,
        staffNote: "Pickup at lobby",
        saleDate: "2026-12-25",
        tripDate: "2026-12-25",
        pickupTime: "08:30",
        paymentStatus: "unpaid",
        paidStatus: "unpaid",
        tourCostSatang: 90000,
        commissionSatang: 30000,
        guestName: "Mina",
        guestPhone: "0810000000",
        guestEmail: "mina@example.com",
      },
      proposed: {
        name: "Doi Suthep morning",
        amountSatang: 180000,
        guests: 3,
        staffNote: "Pickup at lobby",
        saleDate: "2026-12-25",
        tripDate: "2026-12-25",
        pickupTime: "08:30",
        paymentStatus: "unpaid",
        paidStatus: "unpaid",
        tourCostSatang: 90000,
        commissionSatang: 30000,
        guestName: "Mina",
        guestPhone: "0810000000",
        guestEmail: "mina@example.com",
      },
    });
    assert.equal(
      tripRows.find((row) => row.label === "Amount")?.oldValue,
      "฿1,500.00",
    );
    assert.equal(
      tripRows.find((row) => row.label === "Amount")?.newValue,
      "฿1,800.00",
    );
    assert.equal(tripRows.find((row) => row.label === "Guests")?.oldValue, "2");
    assert.equal(tripRows.find((row) => row.label === "Guests")?.newValue, "3");

    const expenseRows = deskEditChangeRows({
      recordKind: "expense",
      previous: {
        name: "Laundry detergent",
        amountSatang: 45000,
        staffNote: "Makro",
        expenseDate: "2026-12-24",
      },
      proposed: {
        name: "Laundry soap",
        amountSatang: 52000,
        staffNote: "Corrected receipt",
        expenseDate: "2026-12-24",
      },
    });
    assert.equal(
      expenseRows.find((row) => row.label === "Charge")?.oldValue,
      "Laundry detergent",
    );
    assert.equal(
      expenseRows.find((row) => row.label === "Charge")?.newValue,
      "Laundry soap",
    );
  });

  it("lets desk cancel only their own pending request", () => {
    const own = {
      status: "pending" as const,
      requestedBy: "desk",
    };
    assert.equal(
      deskCanCancelEditRequest(own, { subject: "desk", isAdmin: false }),
      true,
    );
    assert.equal(
      deskCanCancelEditRequest(own, { subject: "other-desk", isAdmin: false }),
      false,
    );
    assert.equal(
      deskCanCancelEditRequest(own, { subject: "admin", isAdmin: true }),
      false,
    );
    assert.equal(
      deskCanCancelEditRequest(
        { status: "cancelled", requestedBy: "desk" },
        { subject: "desk", isAdmin: false },
      ),
      false,
    );
  });

  it("marks a pending request cancelled", () => {
    const created = mockUpsertDeskEditRequest({
      recordKind: "expense",
      recordId: "mock-expense-cancel",
      recordLabel: "Soap",
      previous: {
        name: "Soap",
        amountSatang: 1000,
        staffNote: null,
        expenseDate: "2026-12-24",
      },
      proposed: {
        name: "Soap bar",
        amountSatang: 1200,
        staffNote: null,
        expenseDate: "2026-12-24",
      },
      requestedBy: "desk",
    });
    const cancelled = mockResolveDeskEditRequest(created.id, "cancelled");
    assert.equal(cancelled.status, "cancelled");
    assert.equal(
      mockListPendingDeskEditRequests().some(
        (request) => request.id === created.id,
      ),
      false,
    );
  });
});
