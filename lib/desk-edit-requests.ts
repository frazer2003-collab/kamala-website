import type { DeskLaundryLine } from "@/lib/desk-laundry";
import { formatLaundryMeasure } from "@/lib/desk-laundry";
import { formatSatang } from "@/lib/desk-money";
import type { DeskTourPaymentStatus } from "@/lib/desk-ops-data";
import type { DeskLaundryCategory, DeskLaundryStatus } from "@/lib/desk-laundry";

export const DESK_EDIT_RECORD_KINDS = ["laundry", "trip", "expense"] as const;
export type DeskEditRecordKind = (typeof DESK_EDIT_RECORD_KINDS)[number];

export const DESK_EDIT_REQUEST_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
] as const;
export type DeskEditRequestStatus = (typeof DESK_EDIT_REQUEST_STATUSES)[number];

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
  previous: DeskEditProposal | null;
  proposed: DeskEditProposal;
  requestedBy: string;
  status: DeskEditRequestStatus;
  createdAt: string;
  updatedAt: string;
};

export type DeskEditChangeRow = {
  label: string;
  oldValue: string;
  newValue: string;
};

export function isDeskEditRecordKind(value: string): value is DeskEditRecordKind {
  return DESK_EDIT_RECORD_KINDS.includes(value as DeskEditRecordKind);
}

export function isDeskEditRequestStatus(
  value: string,
): value is DeskEditRequestStatus {
  return DESK_EDIT_REQUEST_STATUSES.includes(value as DeskEditRequestStatus);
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

/** Desk may cancel only a pending request they themselves sent. */
export function deskCanCancelEditRequest(
  request: Pick<DeskRecordEditRequest, "status" | "requestedBy">,
  actor: { subject: string; isAdmin: boolean },
) {
  return (
    !actor.isAdmin &&
    request.status === "pending" &&
    Boolean(actor.subject) &&
    request.requestedBy === actor.subject
  );
}

function dash(value: string | null | undefined) {
  const text = value?.trim();
  return text ? text : "—";
}

function laundryCategoryLabel(category: DeskLaundryCategory) {
  return category === "sheets" ? "Sheets" : "Laundry";
}

function paidLabel(status: "unpaid" | "paid" | DeskLaundryStatus) {
  return status === "paid" ? "Paid" : "Unpaid";
}

function paymentLabel(status: DeskTourPaymentStatus) {
  if (status === "stripe") return "Stripe";
  if (status === "qr") return "QR";
  if (status === "cash") return "Cash";
  return "Unpaid";
}

function changeRow(
  label: string,
  oldValue: string,
  newValue: string,
): DeskEditChangeRow {
  return { label, oldValue, newValue };
}

export function deskEditChangeRows(
  request: Pick<DeskRecordEditRequest, "recordKind" | "previous" | "proposed">,
  locale: "th" | "en" = "en",
): DeskEditChangeRow[] {
  if (request.recordKind === "laundry") {
    const previous = request.previous as DeskLaundryEditProposal | null;
    const proposed = request.proposed as DeskLaundryEditProposal;
    return [
      changeRow("Name", dash(previous?.name), dash(proposed.name)),
      changeRow(
        "Category",
        previous ? laundryCategoryLabel(previous.category) : "—",
        laundryCategoryLabel(proposed.category),
      ),
      changeRow(
        "Measure",
        previous ? formatLaundryMeasure(previous, locale) : "—",
        formatLaundryMeasure(proposed, locale),
      ),
      changeRow(
        "Price",
        previous ? formatSatang(previous.priceSatang) : "—",
        formatSatang(proposed.priceSatang),
      ),
      changeRow(
        "Status",
        previous ? paidLabel(previous.status) : "—",
        paidLabel(proposed.status),
      ),
      changeRow("Note", dash(previous?.staffNote), dash(proposed.staffNote)),
    ];
  }
  if (request.recordKind === "trip") {
    const previous = request.previous as DeskTripEditProposal | null;
    const proposed = request.proposed as DeskTripEditProposal;
    return [
      changeRow("Trip", dash(previous?.name), dash(proposed.name)),
      changeRow("Guest", dash(previous?.guestName), dash(proposed.guestName)),
      changeRow("Phone", dash(previous?.guestPhone), dash(proposed.guestPhone)),
      changeRow("Email", dash(previous?.guestEmail), dash(proposed.guestEmail)),
      changeRow("Trip date", dash(previous?.tripDate), dash(proposed.tripDate)),
      changeRow(
        "Pickup",
        dash(previous?.pickupTime),
        dash(proposed.pickupTime),
      ),
      changeRow("Sold", dash(previous?.saleDate), dash(proposed.saleDate)),
      changeRow(
        "Guests",
        previous ? String(previous.guests) : "—",
        String(proposed.guests),
      ),
      changeRow(
        "Amount",
        previous ? formatSatang(previous.amountSatang) : "—",
        formatSatang(proposed.amountSatang),
      ),
      changeRow(
        "Status",
        previous ? paidLabel(previous.paidStatus) : "—",
        paidLabel(proposed.paidStatus),
      ),
      changeRow(
        "Tour cost",
        previous ? formatSatang(previous.tourCostSatang) : "—",
        formatSatang(proposed.tourCostSatang),
      ),
      changeRow(
        "Tour commission",
        previous ? formatSatang(previous.commissionSatang) : "—",
        formatSatang(proposed.commissionSatang),
      ),
      changeRow(
        "Payment",
        previous ? paymentLabel(previous.paymentStatus) : "—",
        paymentLabel(proposed.paymentStatus),
      ),
      changeRow("Note", dash(previous?.staffNote), dash(proposed.staffNote)),
    ];
  }
  const previous = request.previous as DeskExpenseEditProposal | null;
  const proposed = request.proposed as DeskExpenseEditProposal;
  return [
    changeRow("Charge", dash(previous?.name), dash(proposed.name)),
    changeRow(
      "Cost",
      previous ? formatSatang(previous.amountSatang) : "—",
      formatSatang(proposed.amountSatang),
    ),
    changeRow(
      "Date",
      dash(previous?.expenseDate),
      dash(proposed.expenseDate),
    ),
    changeRow("Note", dash(previous?.staffNote), dash(proposed.staffNote)),
  ];
}
