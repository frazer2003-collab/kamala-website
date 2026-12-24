import { type Booking, type BookingStatus } from "@/lib/content";
import { parseBedSetup } from "@/lib/bed-setup";
import { parseBookingSource } from "@/lib/booking-source";
import { parsePaymentCollectedVia, type PaymentCollectedVia } from "@/lib/payment-collected";
import { bookingReservesRoom } from "@/lib/booking-reservation";
import { parseStayEndReason } from "@/lib/stay-end-reason";
import { resolveStayStatusFromDates } from "@/lib/stay-status";
import { getCalendarMonthBounds, monthOverlapsBooking } from "@/lib/calendar";
import {
  createStaffSupabaseClient,
  hasStaffSupabaseConfig,
  type BookingRequestRow,
} from "@/lib/supabase";

export const PENDING_BOOKING_STATUSES = ["awaiting", "needs-reply", "new"] as const;

/**
 * Stays fetched for the staff calendar tape.
 * Unverified Thai bank claims stay in Requests until staff confirm —
 * they do not hold guest inventory and are filtered off the tape.
 */
export const CALENDAR_BOOKING_FILTER =
  "status.eq.confirmed,deposit_paid_at.not.is.null,bank_transfer_claimed_at.not.is.null";

export type StaffStayChange = {
  roomId: string;
  arrivalDate: string;
  departureDate: string;
  balance: number;
};

export type StaffBooking = Booking & {
  databaseId: string | null;
  /** Raw booking created_at for sorting and ledger dates. */
  createdAt?: string | null;
  bankTransferClaimed: boolean;
  stripePaymentIntentId: string | null;
  /** How staff collected payment when they marked Paid (not Stripe). */
  paymentCollectedVia?: PaymentCollectedVia | null;
  /** Last day staff marked this stay cleaned (Home deep-clean board). */
  housekeepingCleanedOn?: string | null;
  /** Guest move waiting on a bank top-up staff must confirm. */
  pendingStayChange?: StaffStayChange | null;
  /** Bank refund staff still owe after a cheaper guest change. */
  refundDue?: number;
};

export function hasStaffStayChangeTask(booking: StaffBooking) {
  // Declined stays with refund_due are closed refunds on Transfers, not stay-change.
  if (booking.status === "declined") {
    return false;
  }
  return Boolean(booking.pendingStayChange) || (booking.refundDue ?? 0) > 0;
}

/** Cancelled stay waiting for staff to start the refund on Transfers. */
export function needsClosedRefund(booking: StaffBooking) {
  return (
    booking.status === "declined" &&
    booking.depositPaid &&
    (booking.refundDue ?? 0) > 0
  );
}

export function getStaffBookingKey(booking: StaffBooking) {
  return booking.databaseId ?? booking.id;
}

function formatDateRange(arrival: string, departure: string) {
  const arrivalDate = new Date(`${arrival}T00:00:00`);
  const departureDate = new Date(`${departure}T00:00:00`);
  const formatter = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  });

  if (
    Number.isNaN(arrivalDate.getTime()) ||
    Number.isNaN(departureDate.getTime())
  ) {
    return `${arrival} - ${departure}`;
  }

  return `${formatter.format(arrivalDate)}-${formatter.format(departureDate)}`;
}

function formatRequestedAt(createdAt: string) {
  const created = new Date(createdAt);
  const diffMs = Date.now() - created.getTime();
  const minutes = Math.max(1, Math.round(diffMs / 60000));

  if (Number.isNaN(created.getTime())) {
    return "Recently";
  }

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(created);
}

function mapStatus(status: BookingRequestRow["status"]): BookingStatus {
  return status;
}

export function mapBookingRequest(
  row: BookingRequestRow,
  roomUnitIdOverride?: string | null,
): StaffBooking {
  return {
    databaseId: row.id,
    id: row.id.slice(0, 8).toUpperCase(),
    guest: row.guest_name,
    room: row.room_name,
    dates: formatDateRange(row.arrival_date, row.departure_date),
    nights: row.nights,
    status: mapStatus(row.status),
    requestedAt: formatRequestedAt(row.created_at),
    createdAt: row.created_at || null,
    note: row.note ?? "",
    contact: row.guest_email,
    phone: row.guest_phone ?? "",
    arrivalDate: row.arrival_date,
    departureDate: row.departure_date,
    roomId: row.room_id,
    estimatedTotal: row.estimated_total,
    depositAmount: row.deposit_amount ?? row.estimated_total,
    depositPaid: Boolean(row.deposit_paid_at),
    bookingSource: parseBookingSource(row.booking_source),
    bankTransferClaimed: Boolean(row.bank_transfer_claimed_at),
    stripePaymentIntentId: row.stripe_payment_intent_id ?? null,
    paymentCollectedVia: parsePaymentCollectedVia(row.payment_collected_via),
    stayStatus: resolveStayStatusFromDates(row.arrival_date, row.departure_date),
    stayEndReason: parseStayEndReason(row.stay_end_reason),
    staffNote: row.staff_note ?? "",
    roomUnitId: roomUnitIdOverride ?? row.room_unit_id ?? null,
    roomNumber: null,
    bedSetup: parseBedSetup(row.bed_setup),
    housekeepingCleanedOn: row.housekeeping_cleaned_on ?? null,
    pendingStayChange:
      row.pending_room_id && row.pending_arrival_date && row.pending_departure_date
        ? {
            roomId: row.pending_room_id,
            arrivalDate: row.pending_arrival_date,
            departureDate: row.pending_departure_date,
            balance: row.pending_balance ?? 0,
          }
        : null,
    refundDue: row.refund_due ?? 0,
  };
}

async function getBookingRoomUnitMap(
  supabase: ReturnType<typeof createStaffSupabaseClient>,
) {
  const map = new Map<string, string>();
  const { data, error } = await supabase.rpc("staff_booking_room_unit_map");
  if (error || !data) {
    return map;
  }

  for (const row of data) {
    if (row.id && row.room_unit_id) {
      map.set(row.id, row.room_unit_id);
    }
  }

  return map;
}

/** Guest started checkout but did not finish (bank/QR hold or abandoned card page). */
export function isAbandonedCheckoutHold(
  booking: Pick<
    StaffBooking,
    "status" | "depositPaid" | "bankTransferClaimed" | "stripePaymentIntentId"
  >,
) {
  return (
    booking.status === "pending_payment" &&
    !booking.depositPaid &&
    !booking.bankTransferClaimed &&
    !booking.stripePaymentIntentId
  );
}

/** Guest tapped I've paid; staff has not verified the transfer yet. */
export function isUnverifiedBankHold(
  booking: Pick<StaffBooking, "status" | "depositPaid" | "bankTransferClaimed">,
) {
  if (booking.depositPaid || !booking.bankTransferClaimed) {
    return false;
  }

  return (
    booking.status === "awaiting" ||
    booking.status === "needs-reply" ||
    booking.status === "new"
  );
}

/** Holds staff can cancel from Requests without a decline email (no verified payment). */
export function isStaffCancellableHold(booking: StaffBooking) {
  return isAbandonedCheckoutHold(booking) || isUnverifiedBankHold(booking);
}

export function isPendingBooking(booking: StaffBooking) {
  if (isAbandonedCheckoutHold(booking)) {
    return true;
  }

  if (booking.status === "awaiting") {
    return booking.depositPaid || booking.bankTransferClaimed;
  }

  return PENDING_BOOKING_STATUSES.includes(
    booking.status as (typeof PENDING_BOOKING_STATUSES)[number],
  );
}

export type OpenRequestsSummary = {
  total: number;
  needsReply: number;
  checkoutHolds: number;
  awaitingPayment: number;
  newRequests: number;
  refundsToSend: number;
  stayChanges: number;
};

export function summarizeOpenRequests(bookings: StaffBooking[]): OpenRequestsSummary {
  let needsReply = 0;
  let checkoutHolds = 0;
  let awaitingPayment = 0;
  let newRequests = 0;
  let refundsToSend = 0;
  let stayChanges = 0;

  for (const booking of bookings) {
    if (needsClosedRefund(booking)) {
      refundsToSend += 1;
      continue;
    }
    if (hasStaffStayChangeTask(booking)) {
      stayChanges += 1;
      continue;
    }
    if (booking.status === "needs-reply") {
      needsReply += 1;
    } else if (isAbandonedCheckoutHold(booking)) {
      checkoutHolds += 1;
    } else if (booking.status === "awaiting") {
      awaitingPayment += 1;
    } else if (booking.status === "new") {
      newRequests += 1;
    }
  }

  return {
    total: bookings.length,
    needsReply,
    checkoutHolds,
    awaitingPayment,
    newRequests,
    refundsToSend,
    stayChanges,
  };
}

export function openRequestsHref(summary: OpenRequestsSummary) {
  if (summary.needsReply > 0) {
    return "/staff/transfers?filter=needs-reply&view=inbox";
  }

  if (summary.refundsToSend > 0 || summary.stayChanges > 0) {
    return "/staff/transfers?view=inbox";
  }

  if (summary.awaitingPayment > 0) {
    return "/staff/transfers?filter=awaiting&view=inbox";
  }

  return "/staff/transfers?view=inbox";
}

export function openRequestsDetailParts(summary: OpenRequestsSummary) {
  const parts: string[] = [];
  if (summary.needsReply > 0) {
    parts.push(
      `${summary.needsReply} waiting for a reply`,
    );
  }
  if (summary.refundsToSend > 0) {
    parts.push(
      `${summary.refundsToSend} refund${summary.refundsToSend === 1 ? "" : "s"} to send`,
    );
  }
  if (summary.stayChanges > 0) {
    parts.push(
      `${summary.stayChanges} stay change${summary.stayChanges === 1 ? "" : "s"}`,
    );
  }
  if (summary.checkoutHolds > 0) {
    parts.push(
      `${summary.checkoutHolds} checkout hold${summary.checkoutHolds === 1 ? "" : "s"}`,
    );
  }
  if (summary.awaitingPayment > 0) {
    parts.push(
      `${summary.awaitingPayment} transfer to check`,
    );
  }
  if (summary.newRequests > 0) {
    parts.push(`${summary.newRequests} new`);
  }
  return parts;
}

export function openRequestsWarningCopy(summary: OpenRequestsSummary) {
  if (summary.total === 0) {
    return null;
  }

  const parts = openRequestsDetailParts(summary);
  const detail = parts.length > 0 ? ` — ${parts.join(", ")}` : "";
  const itemLabel = summary.total === 1 ? "item" : "items";

  return `${summary.total} open ${itemLabel} in Transfers${detail}. Check Thai bank payments there before assigning doors on the calendar.`;
}

/**
 * Visible on the staff calendar tape for room assignment.
 * Unverified bank-transfer claims stay off the tape until Requests approval.
 * Guest inventory is held separately by `bookingReservesRoom` (paid / confirmed only).
 */
export function isCalendarBooking(
  booking: Pick<Booking, "status" | "depositPaid"> & {
    bankTransferClaimed?: boolean;
    stripePaymentIntentId?: string | null;
  },
) {
  if (booking.status === "declined") {
    return false;
  }

  // Waiting in Requests — not assignable on the calendar yet.
  if (booking.bankTransferClaimed && !booking.depositPaid) {
    return false;
  }

  // Unpaid checkout — no calendar tape until card paid or staff confirms bank transfer.
  if (booking.status === "pending_payment") {
    return false;
  }

  if (booking.status === "confirmed") {
    return true;
  }

  if (booking.depositPaid) {
    return true;
  }

  return false;
}

/** True only for rare pre-confirm holds — Thai QR waiting in Requests does not hold. */
export function isInventoryHoldBooking(
  booking: Pick<Booking, "status" | "depositPaid"> & {
    bankTransferClaimed?: boolean;
  },
) {
  if (booking.status === "declined" || booking.depositPaid) {
    return false;
  }

  // Unverified Thai QR / bank claims wait in Requests without taking allocation.
  if (booking.bankTransferClaimed) {
    return false;
  }

  return bookingReservesRoom({
    status: booking.status,
    deposit_paid_at: null,
    bank_transfer_claimed_at: null,
  });
}

function isConfirmedBooking(booking: Booking) {
  return isCalendarBooking(booking);
}

type BookingQueryResult = {
  bookings: StaffBooking[];
  source: "sample" | "supabase";
  error: string | null;
};

async function fetchBookingsFromSupabase(
  statuses: BookingRequestRow["status"][],
  orderBy: "created_at" | "arrival_date" | "updated_at",
) {
  if (!hasStaffSupabaseConfig()) {
    return {
      bookings: [],
      source: "sample",
      error: "Supabase is not configured. Connect the database to load live bookings.",
    };
  }

  try {
    const supabase = createStaffSupabaseClient();
    const { data, error } = await supabase
      .from("booking_requests")
      .select("*")
      .in("status", statuses)
      .order(orderBy, {
        ascending: orderBy === "arrival_date",
      })
      .limit(100);

    if (error || !data) {
      return {
        bookings: [],
        source: "supabase",
        error: "Could not load bookings from Supabase.",
      };
    }

    return {
      bookings: data.map((row) => mapBookingRequest(row)),
      source: "supabase",
      error: null,
    };
  } catch {
    return {
      bookings: [],
      source: "supabase",
      error: "Supabase is not configured correctly.",
    };
  }
}

/** Confirmed stays with a guest-change transfer to confirm or a refund to send. */
async function getStayChangeTasks(): Promise<StaffBooking[]> {
  if (!hasStaffSupabaseConfig()) {
    return [];
  }

  try {
    const { data, error } = await createStaffSupabaseClient()
      .from("booking_requests")
      .select("*")
      .eq("status", "confirmed")
      .or("pending_room_id.not.is.null,refund_due.gt.0")
      .order("updated_at", { ascending: false })
      .limit(50);

    // Columns are missing until supabase/migrate-guest-stay-change.sql runs.
    if (error || !data) {
      return [];
    }
    return data.map((row) => mapBookingRequest(row));
  } catch {
    return [];
  }
}

async function getDeclinedRefundTasks(): Promise<StaffBooking[]> {
  if (!hasStaffSupabaseConfig()) {
    return [];
  }

  try {
    const { data, error } = await createStaffSupabaseClient()
      .from("booking_requests")
      .select("*")
      .eq("status", "declined")
      .gt("refund_due", 0)
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error || !data) {
      return [];
    }
    return data.map((row) => mapBookingRequest(row));
  } catch {
    return [];
  }
}

export async function getStaffBookingRequests() {
  const [result, stayChangeTasks, declinedRefunds] = await Promise.all([
    fetchBookingsFromSupabase(
      [...PENDING_BOOKING_STATUSES, "pending_payment"],
      "created_at",
    ),
    getStayChangeTasks(),
    getDeclinedRefundTasks(),
  ]);

  return {
    ...result,
    bookings: [
      ...declinedRefunds,
      ...stayChangeTasks,
      ...result.bookings.filter(isPendingBooking),
    ],
  };
}

export async function getDeclinedBookings() {
  return fetchBookingsFromSupabase(["declined"], "updated_at");
}

const BOOKING_RANGE_STATUSES = [
  "confirmed",
  "pending_payment",
  "awaiting",
  "needs-reply",
  "declined",
  "new",
] as const;

/** Inclusive Bangkok calendar-day bounds for timestamptz filters. */
export function bangkokCreatedAtBounds(fromIso: string, toIso: string) {
  return {
    createdFrom: `${fromIso}T00:00:00+07:00`,
    createdToExclusive: `${addIsoDay(toIso, 1)}T00:00:00+07:00`,
  };
}

function addIsoDay(iso: string, days: number) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/** Bookings that occupy a night inside a date range (includes declined). */
export async function getBookingsForDateRange(fromIso: string, toIso: string) {
  if (!hasStaffSupabaseConfig()) {
    return {
      bookings: [],
      source: "sample" as const,
      error: "Supabase is not configured. Connect the database to load live bookings.",
    };
  }

  try {
    const supabase = createStaffSupabaseClient();
    const { data, error } = await supabase
      .from("booking_requests")
      .select("*")
      .lte("arrival_date", toIso)
      .gt("departure_date", fromIso)
      .in("status", [...BOOKING_RANGE_STATUSES])
      .order("arrival_date", { ascending: true })
      .limit(500);

    const unitMap =
      error || !data ? new Map<string, string>() : await getBookingRoomUnitMap(supabase);

    if (error || !data) {
      return {
        bookings: [],
        source: "supabase" as const,
        error: "Could not load bookings from Supabase.",
      };
    }

    return {
      bookings: data.map((row) =>
        mapBookingRequest(row, unitMap.get(row.id) ?? row.room_unit_id ?? null),
      ),
      source: "supabase" as const,
      error: null,
    };
  } catch {
    return {
      bookings: [],
      source: "supabase" as const,
      error: "Supabase is not configured correctly.",
    };
  }
}

/** Bookings whose created_at falls on a Bangkok calendar day in [fromIso, toIso]. */
export async function getBookingsBookedInDateRange(fromIso: string, toIso: string) {
  if (!hasStaffSupabaseConfig()) {
    return {
      bookings: [],
      source: "sample" as const,
      error: "Supabase is not configured. Connect the database to load live bookings.",
    };
  }

  try {
    const supabase = createStaffSupabaseClient();
    const { createdFrom, createdToExclusive } = bangkokCreatedAtBounds(fromIso, toIso);
    const { data, error } = await supabase
      .from("booking_requests")
      .select("*")
      .gte("created_at", createdFrom)
      .lt("created_at", createdToExclusive)
      .in("status", [...BOOKING_RANGE_STATUSES])
      .order("created_at", { ascending: false })
      .limit(500);

    const unitMap =
      error || !data ? new Map<string, string>() : await getBookingRoomUnitMap(supabase);

    if (error || !data) {
      return {
        bookings: [],
        source: "supabase" as const,
        error: "Could not load bookings from Supabase.",
      };
    }

    return {
      bookings: data.map((row) =>
        mapBookingRequest(row, unitMap.get(row.id) ?? row.room_unit_id ?? null),
      ),
      source: "supabase" as const,
      error: null,
    };
  } catch {
    return {
      bookings: [],
      source: "supabase" as const,
      error: "Supabase is not configured correctly.",
    };
  }
}

const RESERVATIONS_FIND_LIMIT = 2000;

/** Recent website stays for Find across all dates (name, code, phone, email). */
export async function getBookingsForReservationsFind() {
  if (!hasStaffSupabaseConfig()) {
    return {
      bookings: [],
      source: "sample" as const,
      error: "Supabase is not configured. Connect the database to load live bookings.",
    };
  }

  try {
    const supabase = createStaffSupabaseClient();
    const { data, error } = await supabase
      .from("booking_requests")
      .select("*")
      .in("status", [...BOOKING_RANGE_STATUSES])
      .order("created_at", { ascending: false })
      .limit(RESERVATIONS_FIND_LIMIT);

    const unitMap =
      error || !data ? new Map<string, string>() : await getBookingRoomUnitMap(supabase);

    if (error || !data) {
      return {
        bookings: [],
        source: "supabase" as const,
        error: "Could not load bookings from Supabase.",
      };
    }

    return {
      bookings: data.map((row) =>
        mapBookingRequest(row, unitMap.get(row.id) ?? row.room_unit_id ?? null),
      ),
      source: "supabase" as const,
      error: null,
    };
  } catch {
    return {
      bookings: [],
      source: "supabase" as const,
      error: "Supabase is not configured correctly.",
    };
  }
}

export async function getStaffBookingById(bookingId: string) {
  if (!bookingId) {
    return null;
  }

  if (!hasStaffSupabaseConfig()) {
    return null;
  }

  try {
    const supabase = createStaffSupabaseClient();
    const { data, error } = await supabase
      .from("booking_requests")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return mapBookingRequest(data);
  } catch {
    return null;
  }
}

/**
 * Calendar stays for a month, or the oldest 300 when no month is passed.
 * Do not use the unscoped form to find a stay by id — recent stays fall off
 * that list. Prefer getStaffBookingById or getConfirmedBookingsOverlappingRange.
 */
export async function getConfirmedBookings(month?: { year: number; month: number }) {
  if (!hasStaffSupabaseConfig()) {
    return {
      bookings: [],
      source: "sample" as const,
      error: "Supabase is not configured. Connect the database to load the calendar.",
    };
  }

  try {
    const supabase = createStaffSupabaseClient();
    let query = supabase
      .from("booking_requests")
      .select("*")
      .or(CALENDAR_BOOKING_FILTER)
      .order("arrival_date", { ascending: true });

    if (month) {
      const { monthStart, monthEnd } = getCalendarMonthBounds(month.year, month.month);
      query = query.lte("arrival_date", monthEnd).gt("departure_date", monthStart);
    } else {
      query = query.limit(300);
    }

    const { data, error } = await query;
    const unitMap = error || !data ? new Map<string, string>() : await getBookingRoomUnitMap(supabase);

    if (error || !data) {
      return {
        bookings: [],
        source: "supabase" as const,
        error: "Could not load bookings from Supabase.",
      };
    }

    const calendarBookings = data
      .map((row) => mapBookingRequest(row, unitMap.get(row.id) ?? row.room_unit_id ?? null))
      .filter(isCalendarBooking);

    return {
      bookings: calendarBookings,
      source: "supabase" as const,
      error: null,
    };
  } catch {
    return {
      bookings: [],
      source: "supabase" as const,
      error: "Supabase is not configured correctly.",
    };
  }
}

/** Confirmed/calendar stays whose nights overlap [fromIso, toIso] inclusive. */
export async function getConfirmedBookingsOverlappingRange(
  fromIso: string,
  toIso: string,
) {
  if (!hasStaffSupabaseConfig()) {
    return {
      bookings: [],
      source: "sample" as const,
      error: "Supabase is not configured. Connect the database to load the calendar.",
    };
  }

  try {
    const supabase = createStaffSupabaseClient();
    const { data, error } = await supabase
      .from("booking_requests")
      .select("*")
      .or(CALENDAR_BOOKING_FILTER)
      .lte("arrival_date", toIso)
      .gt("departure_date", fromIso)
      .order("arrival_date", { ascending: true })
      .limit(500);

    const unitMap =
      error || !data ? new Map<string, string>() : await getBookingRoomUnitMap(supabase);

    if (error || !data) {
      return {
        bookings: [],
        source: "supabase" as const,
        error: "Could not load bookings from Supabase.",
      };
    }

    return {
      bookings: data
        .map((row) =>
          mapBookingRequest(row, unitMap.get(row.id) ?? row.room_unit_id ?? null),
        )
        .filter(isCalendarBooking),
      source: "supabase" as const,
      error: null,
    };
  } catch {
    return {
      bookings: [],
      source: "supabase" as const,
      error: "Supabase is not configured correctly.",
    };
  }
}

export async function getConfirmedBookingById(bookingId: string) {
  if (!bookingId) {
    return null;
  }

  if (!hasStaffSupabaseConfig()) {
    return null;
  }

  try {
    const supabase = createStaffSupabaseClient();
    const [{ data, error }, unitMap] = await Promise.all([
      supabase.from("booking_requests").select("*").eq("id", bookingId).maybeSingle(),
      getBookingRoomUnitMap(supabase),
    ]);

    if (error || !data) {
      return null;
    }

    const booking = mapBookingRequest(
      data,
      unitMap.get(data.id) ?? data.room_unit_id ?? null,
    );
    if (!isCalendarBooking(booking)) {
      return null;
    }

    return booking;
  } catch {
    return null;
  }
}
