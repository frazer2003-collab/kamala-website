import { shiftCalendarMonth } from "@/lib/calendar";
import {
  GUEST_NIGHT_AVAILABILITY_MAX_DAYS,
  guestNightAvailabilityLatestIso,
} from "@/lib/guest-night-availability-shared";

export type GuestCalendarMonth = {
  year: number;
  month: number;
};

function monthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function addIsoDays(iso: string, days: number) {
  const next = new Date(`${iso}T00:00:00`);
  next.setDate(next.getDate() + days);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
}

function parseMonthFromIso(iso: string): GuestCalendarMonth {
  return {
    year: Number(iso.slice(0, 4)),
    month: Number(iso.slice(5, 7)),
  };
}

function endOfMonthIso(year: number, month: number) {
  const daysInMonth = new Date(year, month, 0).getDate();
  return `${monthKey(year, month)}-${String(daysInMonth).padStart(2, "0")}`;
}

/** Inclusive night window the guest calendar should verify for a visible month. */
export function guestCalendarMonthWindow({
  year,
  month,
  todayIso,
  includeNextMonth,
}: {
  year: number;
  month: number;
  todayIso: string;
  includeNextMonth: boolean;
}) {
  const start = `${monthKey(year, month)}-01`;
  const endOfMonth = endOfMonthIso(year, month);
  const next = shiftCalendarMonth(year, month, 1);
  const endOfNext = endOfMonthIso(next.year, next.month);

  let from = start < todayIso ? todayIso : start;
  let to = includeNextMonth ? endOfNext : endOfMonth;

  const latest = guestNightAvailabilityLatestIso(todayIso);
  if (to > latest) {
    to = latest;
  }
  if (from > to) {
    from = todayIso;
    to = todayIso > endOfMonth ? todayIso : endOfMonth;
    if (to > latest) {
      to = latest;
    }
  }

  return { from, to };
}

/** Months a guest may open, from this month through the public booking horizon. */
export function listGuestCalendarMonths(
  todayIso: string,
  maxDays: number = GUEST_NIGHT_AVAILABILITY_MAX_DAYS,
): GuestCalendarMonth[] {
  const latestIso = addIsoDays(todayIso, maxDays - 1);
  const start = parseMonthFromIso(todayIso);
  const end = parseMonthFromIso(latestIso);
  const months: GuestCalendarMonth[] = [];
  let cursor = start;

  while (
    cursor.year < end.year ||
    (cursor.year === end.year && cursor.month <= end.month)
  ) {
    months.push(cursor);
    cursor = shiftCalendarMonth(cursor.year, cursor.month, 1);
  }

  return months;
}

/** All twelve months of a calendar year, January through December. */
export function listGuestCalendarYearMonths(year: number): GuestCalendarMonth[] {
  return Array.from({ length: 12 }, (_, index) => ({
    year,
    month: index + 1,
  }));
}

/** Years the month picker may show: this year, next year, and any horizon year. */
export function guestCalendarYearBounds(
  todayIso: string,
  maxDays: number = GUEST_NIGHT_AVAILABILITY_MAX_DAYS,
) {
  const todayYear = Number(todayIso.slice(0, 4));
  const latestYear = Number(addIsoDays(todayIso, maxDays - 1).slice(0, 4));
  return {
    minYear: todayYear,
    maxYear: Math.max(todayYear + 1, latestYear),
  };
}

/** A month is choosable when any of its nights fall inside the booking window. */
export function guestCalendarMonthIsSelectable(
  entry: GuestCalendarMonth,
  todayIso: string,
  maxDays: number = GUEST_NIGHT_AVAILABILITY_MAX_DAYS,
) {
  const latestIso = addIsoDays(todayIso, maxDays - 1);
  const start = `${monthKey(entry.year, entry.month)}-01`;
  const end = endOfMonthIso(entry.year, entry.month);
  return end >= todayIso && start <= latestIso;
}
