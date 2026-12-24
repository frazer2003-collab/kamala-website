import type { DeskRecordEditRequest } from "@/lib/desk-edit-requests";
import type {
  DeskExpense,
  DeskLaundryRecord,
  DeskTourSale,
} from "@/lib/desk-ops-data";
import type { DeskLaundryLine } from "@/lib/desk-laundry";
import { getPropertyTodayIso } from "@/lib/calendar";
import { hasStaffSupabaseConfig } from "@/lib/supabase";

/**
 * Local desk records when Supabase is not configured.
 * Used for local sign-in and browser checks; production keeps real desk data.
 */
export function isDeskLocalMock() {
  return process.env.KAMALA_DESK_MOCK === "1" && !hasStaffSupabaseConfig();
}

export function hasDeskRecordsConfig() {
  return hasStaffSupabaseConfig() || isDeskLocalMock();
}

type MockStore = {
  laundry: DeskLaundryRecord[];
  trips: DeskTourSale[];
  expenses: DeskExpense[];
  editRequests: DeskRecordEditRequest[];
};

const globalStore = globalThis as typeof globalThis & {
  __kamalaDeskMock?: MockStore;
};

function nowIso() {
  return new Date().toISOString();
}

function seedStore(): MockStore {
  const created = "2026-12-20T03:00:00.000Z";
  const today = getPropertyTodayIso();
  return {
    laundry: [
      {
        id: "mock-laundry-1",
        name: "Room 4 guest wash",
        category: "laundry",
        grams: 2500,
        count: null,
        lines: [],
        staffNote: "Guest asked for same-day",
        email: null,
        recordedAt: "2026-12-23T04:10:00.000Z",
        receivedAt: null,
        priceSatang: 18000,
        status: "unpaid",
        createdAt: created,
        updatedAt: created,
      },
      {
        id: "mock-laundry-2",
        name: "House sheets",
        category: "sheets",
        grams: null,
        count: 8,
        lines: [
          { key: "fitted_sheet", quantity: 3 },
          { key: "pillow_case", quantity: 5 },
        ],
        staffNote: null,
        email: null,
        recordedAt: "2026-12-22T02:00:00.000Z",
        receivedAt: "2026-12-23T08:00:00.000Z",
        priceSatang: 24000,
        status: "paid",
        createdAt: created,
        updatedAt: created,
      },
    ],
    trips: [
      {
        id: "mock-trip-1",
        name: "Doi Suthep morning",
        amountSatang: 150000,
        guests: 2,
        staffNote: "Pickup at lobby",
        saleDate: today,
        tripDate: today,
        pickupTime: "08:30",
        paymentStatus: "unpaid",
        paidStatus: "unpaid",
        tourCostSatang: 90000,
        commissionSatang: 30000,
        guestName: "Mina",
        guestPhone: "0810000000",
        guestEmail: "mina@example.com",
        actedBy: "staff",
        createdAt: created,
        updatedAt: created,
      },
    ],
    editRequests: [],
    expenses: [
      {
        id: "mock-expense-1",
        name: "Laundry detergent",
        amountSatang: 45000,
        staffNote: "Makro",
        expenseDate: today,
        actedBy: "staff",
        createdAt: created,
        updatedAt: created,
      },
    ],
  };
}

function store(): MockStore {
  if (!globalStore.__kamalaDeskMock) {
    globalStore.__kamalaDeskMock = seedStore();
  }
  if (!globalStore.__kamalaDeskMock.editRequests) {
    globalStore.__kamalaDeskMock.editRequests = [];
  }
  return globalStore.__kamalaDeskMock;
}

function nextId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function mockListDeskLaundry(): DeskLaundryRecord[] {
  return [...store().laundry].sort((left, right) =>
    right.recordedAt.localeCompare(left.recordedAt),
  );
}

export function mockSaveDeskLaundry(input: {
  id?: string;
  name: string;
  category: DeskLaundryRecord["category"];
  grams: number | null;
  count: number | null;
  lines?: DeskLaundryLine[];
  staffNote?: string | null;
  email?: string | null;
  status: DeskLaundryRecord["status"];
  priceSatang: number;
  receivedAt?: string | null;
}): string {
  const laundry = store().laundry;
  const stamp = nowIso();
  if (input.id) {
    const index = laundry.findIndex((row) => row.id === input.id);
    if (index < 0) throw new Error("Laundry record was not found.");
    const current = laundry[index]!;
    laundry[index] = {
      ...current,
      name: input.name,
      category: input.category,
      grams: input.grams,
      count: input.count,
      lines: input.lines ?? [],
      staffNote: input.staffNote || null,
      email: input.email || null,
      status: input.status,
      priceSatang: input.priceSatang,
      receivedAt:
        input.receivedAt !== undefined ? input.receivedAt : current.receivedAt,
      updatedAt: stamp,
    };
    return input.id;
  }
  const id = nextId("mock-laundry");
  laundry.unshift({
    id,
    name: input.name,
    category: input.category,
    grams: input.grams,
    count: input.count,
    lines: input.lines ?? [],
    staffNote: input.staffNote || null,
    email: input.email || null,
    recordedAt: stamp,
    receivedAt: input.receivedAt ?? null,
    priceSatang: input.priceSatang,
    status: input.status,
    createdAt: stamp,
    updatedAt: stamp,
  });
  return id;
}

export function mockMarkDeskLaundryReceived(id: string) {
  const row = store().laundry.find((entry) => entry.id === id);
  if (!row || row.receivedAt) return;
  row.receivedAt = nowIso();
  row.updatedAt = row.receivedAt;
}

export function mockMarkDeskLaundryPaid(id: string) {
  const row = store().laundry.find((entry) => entry.id === id);
  if (!row || !row.receivedAt || row.status !== "unpaid") return;
  row.status = "paid";
  row.updatedAt = nowIso();
}

export function mockDeleteDeskLaundry(id: string) {
  const laundry = store().laundry;
  const index = laundry.findIndex((row) => row.id === id);
  if (index >= 0) laundry.splice(index, 1);
}

export function mockListDeskTourSalesInRange(fromIso: string, toIso: string) {
  const sales = store()
    .trips.filter((sale) => {
      const day = sale.tripDate || sale.saleDate;
      return day >= fromIso && day <= toIso;
    })
    .sort((left, right) => {
      const leftDay = left.tripDate || left.saleDate;
      const rightDay = right.tripDate || right.saleDate;
      return (
        rightDay.localeCompare(leftDay) ||
        right.createdAt.localeCompare(left.createdAt)
      );
    });
  return {
    sales,
    totalSatang: sales.reduce((sum, row) => sum + row.amountSatang, 0),
    count: sales.length,
  };
}

export function mockGetDeskTourSale(id: string) {
  return store().trips.find((sale) => sale.id === id) ?? null;
}

export function mockSaveDeskTourSale(input: {
  name: string;
  amountSatang: number;
  guests: number;
  staffNote?: string | null;
  saleDate: string;
  tripDate?: string | null;
  pickupTime?: string | null;
  paymentStatus?: DeskTourSale["paymentStatus"];
  paidStatus?: DeskTourSale["paidStatus"];
  tourCostSatang?: number;
  commissionSatang?: number;
  guestName?: string | null;
  guestPhone?: string | null;
  guestEmail?: string | null;
  actedBy?: string | null;
}): string {
  const stamp = nowIso();
  const id = nextId("mock-trip");
  const paidStatus =
    input.paidStatus ??
    (input.paymentStatus && input.paymentStatus !== "unpaid" ? "paid" : "unpaid");
  const paymentStatus =
    paidStatus === "unpaid"
      ? "unpaid"
      : input.paymentStatus && input.paymentStatus !== "unpaid"
        ? input.paymentStatus
        : "cash";
  store().trips.unshift({
    id,
    name: input.name,
    amountSatang: input.amountSatang,
    guests: input.guests,
    staffNote: input.staffNote || null,
    saleDate: input.saleDate,
    tripDate: input.tripDate || input.saleDate,
    pickupTime: input.pickupTime?.trim() || null,
    paidStatus,
    paymentStatus,
    tourCostSatang: Math.max(0, input.tourCostSatang ?? 0),
    commissionSatang: Math.max(0, input.commissionSatang ?? 0),
    guestName: input.guestName?.trim() || null,
    guestPhone: input.guestPhone?.trim() || null,
    guestEmail: input.guestEmail?.trim() || null,
    actedBy: input.actedBy || null,
    createdAt: stamp,
    updatedAt: stamp,
  });
  return id;
}

export function mockUpdateDeskTourSale(input: {
  id: string;
  name: string;
  amountSatang: number;
  guests: number;
  staffNote?: string | null;
  saleDate: string;
  tripDate?: string | null;
  pickupTime?: string | null;
  paymentStatus: DeskTourSale["paymentStatus"];
  paidStatus: DeskTourSale["paidStatus"];
  tourCostSatang: number;
  commissionSatang: number;
  guestName?: string | null;
  guestPhone?: string | null;
  guestEmail?: string | null;
}) {
  const trips = store().trips;
  const index = trips.findIndex((sale) => sale.id === input.id);
  if (index < 0) throw new Error("Tour sale was not found.");
  const current = trips[index]!;
  trips[index] = {
    ...current,
    name: input.name,
    amountSatang: input.amountSatang,
    guests: input.guests,
    staffNote: input.staffNote || null,
    saleDate: input.saleDate,
    tripDate: input.tripDate || input.saleDate,
    pickupTime: input.pickupTime?.trim() || null,
    paidStatus: input.paidStatus,
    paymentStatus:
      input.paidStatus === "unpaid"
        ? "unpaid"
        : input.paymentStatus === "unpaid"
          ? "cash"
          : input.paymentStatus,
    tourCostSatang: Math.max(0, input.tourCostSatang),
    commissionSatang: Math.max(0, input.commissionSatang),
    guestName: input.guestName?.trim() || null,
    guestPhone: input.guestPhone?.trim() || null,
    guestEmail: input.guestEmail?.trim() || null,
    updatedAt: nowIso(),
  };
}

export function mockDeleteDeskTourSale(id: string) {
  const trips = store().trips;
  const index = trips.findIndex((sale) => sale.id === id);
  if (index >= 0) trips.splice(index, 1);
}

export function mockListDeskExpensesInRange(fromIso: string, toIso: string) {
  const expenses = store()
    .expenses.filter(
      (row) => row.expenseDate >= fromIso && row.expenseDate <= toIso,
    )
    .sort(
      (left, right) =>
        right.expenseDate.localeCompare(left.expenseDate) ||
        right.createdAt.localeCompare(left.createdAt),
    );
  return {
    expenses,
    truncated: false,
    totalSatang: expenses.reduce((sum, row) => sum + row.amountSatang, 0),
    count: expenses.length,
  };
}

export function mockCreateDeskExpense(input: {
  name: string;
  amountSatang: number;
  staffNote?: string | null;
  expenseDate: string;
  actedBy?: string | null;
}): string {
  const stamp = nowIso();
  const id = nextId("mock-expense");
  store().expenses.unshift({
    id,
    name: input.name,
    amountSatang: input.amountSatang,
    staffNote: input.staffNote?.trim() || null,
    expenseDate: input.expenseDate,
    actedBy: input.actedBy || null,
    createdAt: stamp,
    updatedAt: stamp,
  });
  return id;
}

export function mockUpdateDeskExpense(input: {
  id: string;
  name: string;
  amountSatang: number;
  staffNote?: string | null;
  expenseDate: string;
}) {
  const expenses = store().expenses;
  const index = expenses.findIndex((row) => row.id === input.id);
  if (index < 0) throw new Error("Expense was not found.");
  const current = expenses[index]!;
  expenses[index] = {
    ...current,
    name: input.name,
    amountSatang: input.amountSatang,
    staffNote: input.staffNote?.trim() || null,
    expenseDate: input.expenseDate,
    updatedAt: nowIso(),
  };
}

export function mockDeleteDeskExpense(id: string) {
  const expenses = store().expenses;
  const index = expenses.findIndex((row) => row.id === id);
  if (index >= 0) expenses.splice(index, 1);
}

export function mockListPendingDeskEditRequests(): DeskRecordEditRequest[] {
  return store()
    .editRequests.filter((request) => request.status === "pending")
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function mockUpsertDeskEditRequest(input: {
  recordKind: DeskRecordEditRequest["recordKind"];
  recordId: string;
  recordLabel: string;
  previous: DeskRecordEditRequest["previous"];
  proposed: DeskRecordEditRequest["proposed"];
  requestedBy: string;
}): DeskRecordEditRequest {
  const stamp = nowIso();
  const requests = store().editRequests;
  const existing = requests.find(
    (request) =>
      request.status === "pending" &&
      request.recordKind === input.recordKind &&
      request.recordId === input.recordId,
  );
  if (existing) {
    existing.recordLabel = input.recordLabel;
    existing.previous = input.previous;
    existing.proposed = input.proposed;
    existing.requestedBy = input.requestedBy;
    existing.updatedAt = stamp;
    return existing;
  }
  const created: DeskRecordEditRequest = {
    id: nextId("mock-edit"),
    recordKind: input.recordKind,
    recordId: input.recordId,
    recordLabel: input.recordLabel,
    previous: input.previous,
    proposed: input.proposed,
    requestedBy: input.requestedBy,
    status: "pending",
    createdAt: stamp,
    updatedAt: stamp,
  };
  requests.unshift(created);
  return created;
}

export function mockGetDeskEditRequest(id: string) {
  return store().editRequests.find((request) => request.id === id) ?? null;
}

export function mockResolveDeskEditRequest(
  id: string,
  status: "confirmed" | "rejected" | "cancelled",
) {
  const request = store().editRequests.find((entry) => entry.id === id);
  if (!request || request.status !== "pending") {
    throw new Error("That edit request is no longer waiting.");
  }
  request.status = status;
  request.updatedAt = nowIso();
  return request;
}

export function mockClearPendingDeskEditRequest(
  kind: DeskRecordEditRequest["recordKind"],
  recordId: string,
) {
  const requests = store().editRequests;
  for (const request of requests) {
    if (
      request.status === "pending" &&
      request.recordKind === kind &&
      request.recordId === recordId
    ) {
      request.status = "confirmed";
      request.updatedAt = nowIso();
    }
  }
}
