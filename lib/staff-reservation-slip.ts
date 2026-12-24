import { formatBedSetup } from "@/lib/bed-setup";
import type { StaffBooking } from "@/lib/booking-requests";
import {
  formatBookingSource,
  isOtaBookingSource,
} from "@/lib/booking-source";
import { getPropertyTodayIso } from "@/lib/calendar";
import { formatMoneySuffix, type PropertyCurrency } from "@/lib/currency";
import {
  formatStaffPaidLabel,
} from "@/lib/payment-collected";
import type { PropertySettings } from "@/lib/property-settings";
import {
  isChannelReservation,
  type StaffRoomBlock,
} from "@/lib/room-blocks";
import { countStayNights } from "@/lib/stay-dates";
import { formatStayEndReason } from "@/lib/stay-end-reason";
import type { ReservationRowKind } from "@/lib/staff-reservations";

export type StaffReservationSlipLine = {
  label: string;
  value: string;
};

export type StaffReservationSlip = {
  kind: ReservationRowKind;
  databaseId: string;
  confirmationCode: string;
  propertyName: string;
  propertyTagline: string | null;
  addressLine: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  guestName: string;
  /** Real inbox stored on the reservation. Walk-in placeholders stay null. */
  guestEmail: string | null;
  issuedLabel: string;
  lines: StaffReservationSlipLine[];
  paymentLabel: string;
  stayTotalLabel: string | null;
  amountPaidLabel: string | null;
  footnote: string;
};

const ROOM_SHORT_NAMES: Record<string, string> = {
  courtyard: "Superior",
  garden: "Deluxe",
  loft: "Family",
  ground: "Family GF",
};

export function parseReservationSlipKind(
  value: string | null | undefined,
): ReservationRowKind | null {
  if (value === "website" || value === "channel") {
    return value;
  }
  return null;
}

export function reservationSlipHref(kind: ReservationRowKind, id: string) {
  return `/staff/reservations/slip/${kind}/${encodeURIComponent(id)}`;
}

export function reservationSlipPdfHref(kind: ReservationRowKind, id: string) {
  return `${reservationSlipHref(kind, id)}/pdf`;
}

export function reservationSlipPdfFilename(confirmationCode: string) {
  const safe = confirmationCode.replace(/[^A-Za-z0-9_-]+/g, "").slice(0, 24);
  return `kamala-receipt-${safe || "stay"}.pdf`;
}

function formatSlipDay(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function dash(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed || "—";
}

/** Same walk-in placeholder the desk already stores when a guest has no inbox. */
const WALK_IN_GUEST_EMAIL = "walk-in@kamala.local";

/** Inbox staff can send a receipt to. Blank and walk-in placeholders do not count. */
export function storedReservationGuestEmail(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) {
    return null;
  }
  const normalized = trimmed.toLowerCase();
  if (normalized === WALK_IN_GUEST_EMAIL) {
    return null;
  }
  if (!normalized.includes("@") || !normalized.includes(".")) {
    return null;
  }
  return trimmed;
}

function roomWithDoor(roomName: string, roomNumber: string | null | undefined) {
  const room = roomName.trim() || "Room";
  return roomNumber?.trim() ? `${room} · #${roomNumber.trim()}` : room;
}

function stayNights(arrival: string, departure: string, fallback: number) {
  return countStayNights(arrival, departure) ?? fallback;
}

function websiteStayTotal(
  booking: StaffBooking,
  currency: PropertyCurrency,
) {
  if (!(booking.estimatedTotal > 0)) {
    return "No charge";
  }
  return formatMoneySuffix(booking.estimatedTotal, currency);
}

function websiteAmountPaid(
  booking: StaffBooking,
  currency: PropertyCurrency,
) {
  if (!booking.depositPaid) {
    return null;
  }
  const amount =
    booking.depositAmount > 0 ? booking.depositAmount : booking.estimatedTotal;
  if (!(amount > 0)) {
    return null;
  }
  return formatMoneySuffix(amount, currency);
}

function websitePaymentLabel(booking: StaffBooking) {
  if (!(booking.estimatedTotal > 0) && !booking.depositPaid) {
    return "No charge";
  }
  if (booking.bankTransferClaimed && !booking.depositPaid) {
    return "Transfer to verify";
  }
  return formatStaffPaidLabel({
    depositPaid: booking.depositPaid,
    paidByCard: Boolean(booking.stripePaymentIntentId),
    paidViaOta: isOtaBookingSource(booking.bookingSource),
    paymentCollectedVia: booking.paymentCollectedVia,
  });
}

function websiteStatusLabel(booking: StaffBooking) {
  if (booking.status === "declined") {
    return formatStayEndReason(booking.stayEndReason) ?? "Cancelled";
  }
  if (booking.status === "confirmed") {
    return "Confirmed";
  }
  if (booking.status === "pending_payment" || booking.status === "awaiting") {
    return booking.depositPaid ? "Payment received" : "Awaiting payment";
  }
  if (booking.status === "needs-reply") {
    return "Needs staff reply";
  }
  return "Pending";
}

function propertyFromSettings(settings: PropertySettings) {
  return {
    propertyName: settings.propertyName.trim() || "Kamala",
    propertyTagline: settings.propertyTagline.trim() || null,
    addressLine: settings.addressLine?.trim() || null,
    contactPhone: settings.contactPhone?.trim() || null,
    contactEmail: settings.contactEmail?.trim() || null,
  };
}

export function buildWebsiteReservationSlip(options: {
  booking: StaffBooking;
  settings: PropertySettings;
  issuedOn?: string;
}): StaffReservationSlip | null {
  const databaseId = options.booking.databaseId?.trim();
  if (!databaseId) {
    return null;
  }

  const booking = options.booking;
  const nights = stayNights(
    booking.arrivalDate,
    booking.departureDate,
    booking.nights,
  );
  const issuedOn = options.issuedOn ?? getPropertyTodayIso();
  const stayTotalLabel = websiteStayTotal(booking, options.settings.currency);
  const amountPaidLabel = websiteAmountPaid(booking, options.settings.currency);

  return {
    kind: "website",
    databaseId,
    confirmationCode: booking.id,
    ...propertyFromSettings(options.settings),
    guestName: booking.guest.trim() || "Guest",
    guestEmail: storedReservationGuestEmail(booking.contact),
    issuedLabel: formatSlipDay(issuedOn),
    lines: [
      { label: "Guest", value: dash(booking.guest) },
      { label: "Phone", value: dash(booking.phone) },
      { label: "Email", value: dash(booking.contact) },
      {
        label: "Room",
        value: roomWithDoor(booking.room, booking.roomNumber),
      },
      { label: "Check-in", value: formatSlipDay(booking.arrivalDate) },
      { label: "Check-out", value: formatSlipDay(booking.departureDate) },
      {
        label: "Nights",
        value: `${nights} ${nights === 1 ? "night" : "nights"}`,
      },
      {
        label: "Bed",
        value: booking.bedSetup ? formatBedSetup(booking.bedSetup) : "—",
      },
      {
        label: "Source",
        value: booking.bookingSource
          ? formatBookingSource(booking.bookingSource)
          : "Website",
      },
      { label: "Status", value: websiteStatusLabel(booking) },
      { label: "Confirmation", value: booking.id },
    ],
    paymentLabel: websitePaymentLabel(booking),
    stayTotalLabel,
    amountPaidLabel,
    footnote:
      "This receipt uses the guest, dates, room, and payment saved on the reservation.",
  };
}

export function buildChannelReservationSlip(options: {
  block: StaffRoomBlock;
  roomName?: string | null;
  settings: PropertySettings;
  issuedOn?: string;
}): StaffReservationSlip | null {
  if (!isChannelReservation(options.block)) {
    return null;
  }
  const databaseId = options.block.databaseId?.trim();
  if (!databaseId) {
    return null;
  }

  const block = options.block;
  const nights = stayNights(block.startDate, block.endDate, 1);
  const issuedOn = options.issuedOn ?? getPropertyTodayIso();
  const roomName =
    options.roomName?.trim() ||
    ROOM_SHORT_NAMES[block.roomId] ||
    block.roomId;
  const sourceLabel =
    formatBookingSource(block.bookingSource) !== "—"
      ? formatBookingSource(block.bookingSource)
      : block.channelLabel || "Channel";

  return {
    kind: "channel",
    databaseId,
    confirmationCode: block.id,
    ...propertyFromSettings(options.settings),
    guestName: block.guestName.trim() || block.channelLabel || "Channel guest",
    guestEmail: storedReservationGuestEmail(block.guestEmail),
    issuedLabel: formatSlipDay(issuedOn),
    lines: [
      {
        label: "Guest",
        value: dash(block.guestName.trim() || block.channelLabel),
      },
      { label: "Phone", value: dash(block.guestPhone) },
      { label: "Email", value: dash(block.guestEmail) },
      { label: "Room", value: roomWithDoor(roomName, block.roomNumber) },
      { label: "Check-in", value: formatSlipDay(block.startDate) },
      { label: "Check-out", value: formatSlipDay(block.endDate) },
      {
        label: "Nights",
        value: `${nights} ${nights === 1 ? "night" : "nights"}`,
      },
      { label: "Source", value: sourceLabel },
      { label: "Status", value: "Confirmed" },
      { label: "Confirmation", value: block.id },
    ],
    paymentLabel: "No price recorded",
    stayTotalLabel: null,
    amountPaidLabel: null,
    footnote:
      "Channel stays keep guest, dates, and room in Kamala. The selling price stays with the channel.",
  };
}
