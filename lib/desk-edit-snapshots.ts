import type {
  DeskExpenseEditProposal,
  DeskLaundryEditProposal,
  DeskTripEditProposal,
} from "@/lib/desk-edit-requests";
import type {
  DeskExpense,
  DeskLaundryRecord,
  DeskTourSale,
} from "@/lib/desk-ops-data";

export function laundryRecordToEditProposal(
  record: DeskLaundryRecord,
): DeskLaundryEditProposal {
  return {
    name: record.name,
    category: record.category,
    grams: record.grams,
    count: record.count,
    lines: record.lines,
    staffNote: record.staffNote,
    status: record.status,
    priceSatang: record.priceSatang,
  };
}

export function tripSaleToEditProposal(
  sale: DeskTourSale,
): DeskTripEditProposal {
  return {
    name: sale.name,
    amountSatang: sale.amountSatang,
    guests: sale.guests,
    staffNote: sale.staffNote,
    saleDate: sale.saleDate,
    tripDate: sale.tripDate || sale.saleDate,
    pickupTime: sale.pickupTime,
    paymentStatus: sale.paymentStatus,
    paidStatus: sale.paidStatus,
    tourCostSatang: sale.tourCostSatang,
    commissionSatang: sale.commissionSatang,
    guestName: sale.guestName,
    guestPhone: sale.guestPhone,
    guestEmail: sale.guestEmail,
  };
}

export function expenseRecordToEditProposal(
  expense: DeskExpense,
): DeskExpenseEditProposal {
  return {
    name: expense.name,
    amountSatang: expense.amountSatang,
    staffNote: expense.staffNote,
    expenseDate: expense.expenseDate,
  };
}
