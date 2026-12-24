import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pendingDeskEditForRecord } from "./desk-edit-requests";
import {
  mockListPendingDeskEditRequests,
  mockUpsertDeskEditRequest,
} from "./desk-local-mock";

describe("desk edit requests", () => {
  it("overwrites a pending request for the same record", () => {
    mockUpsertDeskEditRequest({
      recordKind: "expense",
      recordId: "mock-expense-1",
      recordLabel: "Laundry detergent",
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
      pendingDeskEditForRecord(pending, "expense", "mock-expense-1")?.requestedBy,
      "desk",
    );
  });
});
