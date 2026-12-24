"use client";

import { guestCopy } from "@/lib/guest-site-copy";
import {
  guestCalendarMonthIsSelectable,
  guestCalendarYearBounds,
  listGuestCalendarYearMonths,
  type GuestCalendarMonth,
} from "@/lib/guest-calendar-month";
import { guestBookingMonthIsOpen } from "@/lib/guest-booking-months";
import type { Locale } from "@/lib/i18n";

type GuestStayMonthListProps = {
  locale: Locale;
  todayIso: string;
  year: number;
  onYearChange: (year: number) => void;
  onChoose: (month: GuestCalendarMonth) => void;
  closedMonths?: readonly string[];
};

function formatMonthName(year: number, month: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "th" ? "th" : "en", {
    month: "short",
  }).format(new Date(year, month - 1, 1));
}

function formatYearLabel(year: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "th" ? "th" : "en", {
    year: "numeric",
  }).format(new Date(year, 0, 1));
}

export function GuestStayMonthList({
  locale,
  todayIso,
  year,
  onYearChange,
  onChoose,
  closedMonths = [],
}: GuestStayMonthListProps) {
  const todayYear = Number(todayIso.slice(0, 4));
  const todayMonth = Number(todayIso.slice(5, 7));
  const { minYear, maxYear } = guestCalendarYearBounds(todayIso);
  const months = listGuestCalendarYearMonths(year);

  return (
    <div className="guest-stay-cal__year">
      <div className="guest-stay-cal__month-nav">
        <button
          aria-label={guestCopy(locale, "previousYear")}
          className="guest-stay-cal__nav-btn"
          disabled={year <= minYear}
          onClick={() => onYearChange(year - 1)}
          type="button"
        >
          ‹
        </button>
        <p className="guest-stay-cal__month-label">{formatYearLabel(year, locale)}</p>
        <button
          aria-label={guestCopy(locale, "nextYear")}
          className="guest-stay-cal__nav-btn"
          disabled={year >= maxYear}
          onClick={() => onYearChange(year + 1)}
          type="button"
        >
          ›
        </button>
      </div>

      <div className="guest-stay-cal__months">
        {months.map((entry) => {
          const inHorizon = guestCalendarMonthIsSelectable(entry, todayIso);
          const selectable = guestBookingMonthIsOpen(entry, todayIso, closedMonths);
          const staffClosed = inHorizon && !selectable;
          const isCurrent = entry.year === todayYear && entry.month === todayMonth;
          const label = formatMonthName(entry.year, entry.month, locale);
          return (
            <button
              aria-current={isCurrent ? "date" : undefined}
              className={`guest-stay-cal__month-choice${isCurrent ? " guest-stay-cal__month-choice--current" : ""}`}
              disabled={!selectable}
              key={`${entry.year}-${entry.month}`}
              onClick={() => onChoose(entry)}
              type="button"
            >
              <span>{label}</span>
              {staffClosed ? (
                <span className="guest-stay-cal__month-choice-note">
                  {guestCopy(locale, "monthClosed")}
                </span>
              ) : isCurrent ? (
                <span className="guest-stay-cal__month-choice-note">
                  {guestCopy(locale, "thisMonth")}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
