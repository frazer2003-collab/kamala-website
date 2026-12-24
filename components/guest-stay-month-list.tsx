"use client";

import { formatCalendarMonthLabel } from "@/lib/calendar";
import type { GuestCalendarMonth } from "@/lib/guest-calendar-month";
import { guestCopy } from "@/lib/guest-site-copy";
import type { Locale } from "@/lib/i18n";

type GuestStayMonthListProps = {
  locale: Locale;
  months: GuestCalendarMonth[];
  todayIso: string;
  onChoose: (month: GuestCalendarMonth) => void;
};

export function GuestStayMonthList({
  locale,
  months,
  todayIso,
  onChoose,
}: GuestStayMonthListProps) {
  const todayYear = Number(todayIso.slice(0, 4));
  const todayMonth = Number(todayIso.slice(5, 7));

  return (
    <div className="guest-stay-cal__months" role="list">
      {months.map((entry) => {
        const label = formatCalendarMonthLabel(entry.year, entry.month, locale);
        const isCurrent = entry.year === todayYear && entry.month === todayMonth;
        return (
          <button
            className={`guest-stay-cal__month-choice${isCurrent ? " guest-stay-cal__month-choice--current" : ""}`}
            key={`${entry.year}-${entry.month}`}
            onClick={() => onChoose(entry)}
            role="listitem"
            type="button"
          >
            <span>{label}</span>
            {isCurrent ? (
              <span className="guest-stay-cal__month-choice-note">
                {guestCopy(locale, "thisMonth")}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
