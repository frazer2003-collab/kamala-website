import { addIsoDays } from "@/lib/room-day-inventory";
import {
  guestCalendarMonthIsSelectable,
  listGuestCalendarMonths,
  type GuestCalendarMonth,
} from "@/lib/guest-calendar-month";

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * One-time start for default-closed months: every month through April 2027
 * begins open unless staff already closed it. Later months begin closed.
 */
export const INITIAL_OPEN_GUEST_BOOKING_MONTH_CUTOFF = "2027-04";

export function guestBookingMonthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function guestBookingMonthKeyFromIso(iso: string) {
  return iso.slice(0, 7);
}

export function isGuestBookingMonthKey(value: string) {
  return MONTH_KEY.test(value);
}

/** Keep unique YYYY-MM keys, sorted, ignoring anything else. */
export function normalizeGuestBookingMonths(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const keys = new Set<string>();
  for (const entry of value) {
    if (typeof entry === "string" && isGuestBookingMonthKey(entry)) {
      keys.add(entry);
    }
  }

  return [...keys].sort();
}

export function guestBookingMonthIsOpenKey(
  monthKey: string,
  openMonths: readonly string[],
) {
  return openMonths.includes(monthKey);
}

export function guestBookingMonthIsClosed(
  entry: GuestCalendarMonth,
  openMonths: readonly string[],
) {
  return !guestBookingMonthIsOpenKey(
    guestBookingMonthKey(entry.year, entry.month),
    openMonths,
  );
}

/** Horizon month that staff have left open for guest bookings. */
export function guestBookingMonthIsOpen(
  entry: GuestCalendarMonth,
  todayIso: string,
  openMonths: readonly string[],
) {
  return (
    guestCalendarMonthIsSelectable(entry, todayIso) &&
    !guestBookingMonthIsClosed(entry, openMonths)
  );
}

export function listOpenGuestBookingMonths(
  todayIso: string,
  openMonths: readonly string[],
) {
  return listGuestCalendarMonths(todayIso).filter((entry) =>
    guestBookingMonthIsOpen(entry, todayIso, openMonths),
  );
}

/**
 * Months that start open for this change: current bookable months through
 * April 2027, minus any months staff already closed.
 */
export function initialOpenGuestBookingMonths(
  todayIso: string,
  closedMonths: readonly string[] = [],
) {
  const closed = new Set(normalizeGuestBookingMonths([...closedMonths]));
  return listGuestCalendarMonths(todayIso)
    .map((entry) => guestBookingMonthKey(entry.year, entry.month))
    .filter(
      (key) =>
        key <= INITIAL_OPEN_GUEST_BOOKING_MONTH_CUTOFF && !closed.has(key),
    );
}

/**
 * After the one-time seed, stored open months win. Until then, derive the
 * start state from any months staff already closed.
 */
export function resolveGuestOpenBookingMonths({
  todayIso,
  storedOpenMonths,
  storedClosedMonths,
  ready,
}: {
  todayIso: string;
  storedOpenMonths: unknown;
  storedClosedMonths: unknown;
  ready: boolean;
}) {
  if (ready) {
    return normalizeGuestBookingMonths(storedOpenMonths);
  }

  return initialOpenGuestBookingMonths(
    todayIso,
    normalizeGuestBookingMonths(storedClosedMonths),
  );
}

/** Occupied nights of a stay: arrival inclusive, departure exclusive. */
export function stayNightMonthKeys(arrival: string, departure: string) {
  const keys = new Set<string>();
  let cursor = arrival;
  while (cursor < departure) {
    keys.add(guestBookingMonthKeyFromIso(cursor));
    cursor = addIsoDays(cursor, 1);
  }
  return [...keys];
}

export function stayUsesOnlyOpenGuestBookingMonths(
  arrival: string,
  departure: string,
  openMonths: readonly string[],
) {
  return stayNightMonthKeys(arrival, departure).every((key) =>
    openMonths.includes(key),
  );
}

export function toggleGuestOpenBookingMonth(
  openMonths: readonly string[],
  monthKey: string,
  open: boolean,
) {
  const next = new Set(normalizeGuestBookingMonths([...openMonths]));
  if (!isGuestBookingMonthKey(monthKey)) {
    return [...next].sort();
  }

  if (open) {
    next.add(monthKey);
  } else {
    next.delete(monthKey);
  }

  return [...next].sort();
}
