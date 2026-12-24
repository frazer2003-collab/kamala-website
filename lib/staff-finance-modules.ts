import { PROPERTY_TIME_ZONE } from "@/lib/calendar";
import type {
  DeskLaundryRecord,
  DeskTourSale,
} from "@/lib/desk-ops-data";

export type FinancePaidUnpaidSummary = {
  count: number;
  totalSatang: number;
  paidCount: number;
  paidSatang: number;
  unpaidCount: number;
  unpaidSatang: number;
};

export type FinanceExpenseSummary = {
  count: number;
  totalSatang: number;
  truncated: boolean;
};

/** Property-local calendar day for a stored timestamp or ISO date. */
export function propertyDateFromStoredInstant(value: string): string | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleDateString("en-CA", { timeZone: PROPERTY_TIME_ZONE });
}

export function laundryRecordsInRange(
  records: readonly DeskLaundryRecord[],
  fromIso: string,
  toIso: string,
): DeskLaundryRecord[] {
  return records.filter((record) => {
    const day = propertyDateFromStoredInstant(record.recordedAt);
    return Boolean(day && day >= fromIso && day <= toIso);
  });
}

function emptyPaidUnpaid(): FinancePaidUnpaidSummary {
  return {
    count: 0,
    totalSatang: 0,
    paidCount: 0,
    paidSatang: 0,
    unpaidCount: 0,
    unpaidSatang: 0,
  };
}

/** Laundry money already stored on each slip: price_satang and unpaid/paid. */
export function summarizeLaundryFinance(
  records: readonly Pick<DeskLaundryRecord, "priceSatang" | "status">[],
): FinancePaidUnpaidSummary {
  const summary = emptyPaidUnpaid();
  for (const record of records) {
    const amount = Number.isSafeInteger(record.priceSatang)
      ? record.priceSatang
      : 0;
    summary.count += 1;
    summary.totalSatang += amount;
    if (record.status === "paid") {
      summary.paidCount += 1;
      summary.paidSatang += amount;
    } else {
      summary.unpaidCount += 1;
      summary.unpaidSatang += amount;
    }
  }
  return summary;
}

/** Trip sales already stored: amount_satang and unpaid/paid status. */
export function summarizeTripsFinance(
  sales: readonly Pick<
    DeskTourSale,
    "amountSatang" | "paymentStatus" | "paidStatus"
  >[],
): FinancePaidUnpaidSummary {
  const summary = emptyPaidUnpaid();
  for (const sale of sales) {
    const amount = Number.isSafeInteger(sale.amountSatang)
      ? sale.amountSatang
      : 0;
    const unpaid =
      sale.paidStatus === "unpaid" ||
      (sale.paidStatus !== "paid" && sale.paymentStatus === "unpaid");
    summary.count += 1;
    summary.totalSatang += amount;
    if (unpaid) {
      summary.unpaidCount += 1;
      summary.unpaidSatang += amount;
    } else {
      summary.paidCount += 1;
      summary.paidSatang += amount;
    }
  }
  return summary;
}

/** Expense totals already stored on the Expenses page for this range. */
export function summarizeExpensesFinance(input: {
  count: number;
  totalSatang: number;
  truncated: boolean;
}): FinanceExpenseSummary {
  return {
    count: input.count,
    totalSatang: Number.isSafeInteger(input.totalSatang) ? input.totalSatang : 0,
    truncated: input.truncated,
  };
}

export function bahtFromStoredSatang(satang: number) {
  return Math.round(satang / 100);
}
