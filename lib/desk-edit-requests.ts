import type { DeskLaundryLine } from "@/lib/desk-laundry";
import type { DeskTourPaymentStatus } from "@/lib/desk-ops-data";
import type { DeskLaundryCategory, DeskLaundryStatus } from "@/lib/desk-laundry";

export const DESK_EDIT_RECORD_KINDS = ["laundry", "trip", "expense"] as const;
export type DeskEditRecordKind = (typeof DESK_EDIT_RECORD_KINDS)[number];

export type DeskLaundryEditProposal = {
  name: string;
  category: DeskLaundryCategory;
  grams: number | null;
  count: number | null;
  lines: DeskLaundryLine[];
  staffNote: string | null;
  status: DeskLaundryStatus;
  priceSatang: number;
};

export type DeskTripEditProposal = {
  name: string;
  amountSatang: number;
  guests: number;
  staffNote: string | null;
  saleDate: string;
  tripDate: string;
  pickupTime: string | null;
  paymentStatus: DeskTourPaymentStatus;
  paidStatus: "unpaid" | "paid";
  tourCostSatang: number;
  commissionSatang: number;
  guestName: string | null;
  guestPhone: string | null;
  guestEmail: string | null;
};

export type DeskExpenseEditProposal = {
  name: string;
  amountSatang: number;
  staffNote: string | null;
  expenseDate: string;
};

export type DeskEditProposal =
  | DeskLaundryEditProposal
  | DeskTripEditProposal
  | DeskExpenseEditProposal;

export type DeskRecordEditRequest = {
  id: string;
  recordKind: DeskEditRecordKind;
  recordId: string;
  recordLabel: string;
  proposed: DeskEditProposal;
  requestedBy: string;
  status: "pending" | "confirmed" | "rejected";
  createdAt: string;
  updatedAt: string;
};

export function isDeskEditRecordKind(value: string): value is DeskEditRecordKind {
  return DESK_EDIT_RECORD_KINDS.includes(value as DeskEditRecordKind);
}

export function deskEditKindLabel(kind: DeskEditRecordKind) {
  if (kind === "laundry") return "Laundry";
  if (kind === "trip") return "Trips & Tours";
  return "Expenses";
}

export function deskEditRecordHref(kind: DeskEditRecordKind, recordId: string) {
  if (kind === "laundry") {
    return `/staff/laundry?open=${encodeURIComponent(recordId)}`;
  }
  if (kind === "trip") return "/staff/trips";
  return "/staff/expenses";
}

export function pendingDeskEditForRecord(
  requests: readonly DeskRecordEditRequest[],
  kind: DeskEditRecordKind,
  recordId: string,
) {
  return (
    requests.find(
      (request) =>
        request.status === "pending" &&
        request.recordKind === kind &&
        request.recordId === recordId,
    ) ?? null
  );
}
