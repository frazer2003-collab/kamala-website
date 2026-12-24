import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  isDeskLocalMock,
  mockListDeskExpensesInRange,
  mockListDeskLaundry,
  mockListDeskTourSalesInRange,
  mockMarkDeskLaundryPaid,
  mockMarkDeskLaundryReceived,
  mockSaveDeskLaundry,
  mockUpdateDeskExpense,
  mockUpdateDeskTourSale,
} from "./desk-local-mock";
import { getPropertyTodayIso } from "./calendar";

const originalMock = process.env.KAMALA_DESK_MOCK;
const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

afterEach(() => {
  if (originalMock === undefined) delete process.env.KAMALA_DESK_MOCK;
  else process.env.KAMALA_DESK_MOCK = originalMock;
  if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
  if (originalKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  else process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
});

describe("desk local mock", () => {
  it("stays off unless the mock flag is set and Supabase is missing", () => {
    process.env.KAMALA_DESK_MOCK = "1";
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal(isDeskLocalMock(), true);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role";
    assert.equal(isDeskLocalMock(), false);
  });

  it("lets staff rewrite saved laundry, trip, and expense fields", () => {
    const today = getPropertyTodayIso();
    const laundry = mockListDeskLaundry()[0];
    assert.ok(laundry);
    mockSaveDeskLaundry({
      id: laundry.id,
      name: "Room 4 rewritten",
      category: "laundry",
      grams: 1800,
      count: null,
      lines: [],
      staffNote: "Corrected weight",
      email: null,
      status: "paid",
      priceSatang: 20000,
    });
    const updatedLaundry = mockListDeskLaundry().find(
      (row) => row.id === laundry.id,
    );
    assert.equal(updatedLaundry?.name, "Room 4 rewritten");
    assert.equal(updatedLaundry?.grams, 1800);
    assert.equal(updatedLaundry?.priceSatang, 20000);
    assert.equal(updatedLaundry?.status, "paid");

    const trip = mockListDeskTourSalesInRange(today, today).sales[0];
    assert.ok(trip);
    mockUpdateDeskTourSale({
      id: trip.id,
      name: "Doi Suthep afternoon",
      amountSatang: 175000,
      guests: 3,
      staffNote: "Late pickup",
      saleDate: today,
      tripDate: today,
      pickupTime: "13:00",
      paymentStatus: "cash",
      paidStatus: "paid",
      tourCostSatang: 110000,
      commissionSatang: 25000,
      guestName: "Mina Chen",
      guestPhone: "0890000000",
      guestEmail: "mina.chen@example.com",
    });
    const updatedTrip = mockListDeskTourSalesInRange(today, today).sales.find(
      (row) => row.id === trip.id,
    );
    assert.equal(updatedTrip?.name, "Doi Suthep afternoon");
    assert.equal(updatedTrip?.guestName, "Mina Chen");
    assert.equal(updatedTrip?.pickupTime, "13:00");
    assert.equal(updatedTrip?.paymentStatus, "cash");
    assert.equal(updatedTrip?.paidStatus, "paid");
    assert.equal(updatedTrip?.tourCostSatang, 110000);
    assert.equal(updatedTrip?.commissionSatang, 25000);
    assert.equal(updatedTrip?.amountSatang, 175000);

    const expense = mockListDeskExpensesInRange(today, today).expenses[0];
    assert.ok(expense);
    mockUpdateDeskExpense({
      id: expense.id,
      name: "Laundry soap",
      amountSatang: 52000,
      staffNote: "Corrected receipt",
      expenseDate: today,
    });
    const updatedExpense = mockListDeskExpensesInRange(
      today,
      today,
    ).expenses.find((row) => row.id === expense.id);
    assert.equal(updatedExpense?.name, "Laundry soap");
    assert.equal(updatedExpense?.amountSatang, 52000);
    assert.equal(updatedExpense?.staffNote, "Corrected receipt");
  });

  it("marks an unpaid received laundry slip paid in the local mock", () => {
    const id = mockSaveDeskLaundry({
      name: "Verify paid slip",
      category: "laundry",
      grams: 1200,
      count: null,
      lines: [],
      staffNote: null,
      email: null,
      status: "unpaid",
      priceSatang: 9000,
    });
    mockMarkDeskLaundryPaid(id);
    assert.equal(
      mockListDeskLaundry().find((row) => row.id === id)?.status,
      "unpaid",
    );

    mockMarkDeskLaundryReceived(id);
    mockMarkDeskLaundryPaid(id);
    const paid = mockListDeskLaundry().find((row) => row.id === id);
    assert.equal(paid?.status, "paid");
    assert.ok(paid?.receivedAt);
  });
});
