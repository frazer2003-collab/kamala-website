import { addIsoDays } from "@/lib/room-day-inventory";
import {
  guestCalendarMonthIsSelectable,
  listGuestCalendarMonths,
  type GuestCalendarMonth,
} from "@/lib/guest-calendar-month";

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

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
export function normalizeGuestClosedBookingMonths(value: unknown): string[] {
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

export function guestBookingMonthIsClosed(
  entry: GuestCalendarMonth,
  closedMonths: readonly string[],
) {
  return closedMonths.includes(guestBookingMonthKey(entry.year, entry.month));
}

/** Horizon month that staff have left open for guest bookings. */
export function guestBookingMonthIsOpen(
  entry: GuestCalendarMonth,
  todayIso: string,
  closedMonths: readonly string[],
) {
  return (
    guestCalendarMonthIsSelectable(entry, todayIso) &&
    !guestBookingMonthIsClosed(entry, closedMonths)
  );
}

export function listOpenGuestBookingMonths(
  todayIso: string,
  closedMonths: readonly string[],
) {
  return listGuestCalendarMonths(todayIso).filter((entry) =>
    guestBookingMonthIsOpen(entry, todayIso, closedMonths),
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
  closedMonths: readonly string[],
) {
  if (closedMonths.length === 0) {
    return true;
  }

  return stayNightMonthKeys(arrival, departure).every(
    (key) => !closedMonths.includes(key),
  );
}

export function toggleGuestClosedBookingMonth(
  closedMonths: readonly string[],
  monthKey: string,
  open: boolean,
) {
  const next = new Set(normalizeGuestClosedBookingMonths([...closedMonths]));
  if (!isGuestBookingMonthKey(monthKey)) {
    return [...next].sort();
  }

  if (open) {
    next.delete(monthKey);
  } else {
    next.add(monthKey);
  }

  return [...next].sort();
}
