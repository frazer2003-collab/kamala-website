"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { GuestStayMonthList } from "@/components/guest-stay-month-list";
import { useGuestLocale } from "@/components/guest-locale-provider";
import "@/app/guest-stay-calendar.css";
import { guestCopy, guestWeekdays } from "@/lib/guest-site-copy";
import {
  buildCalendarDays,
  formatCalendarMonthLabel,
} from "@/lib/calendar";
import type { GuestCalendarMonth } from "@/lib/guest-calendar-month";
import { lockPageScroll } from "@/lib/page-scroll-lock";

function formatStayDate(iso: string, locale: "en" | "th") {
  return new Intl.DateTimeFormat(locale === "th" ? "th" : "en", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}

type HomeCalendarOpeningProps = {
  arrival: string;
  departure: string;
  focus: "arrival" | "departure";
  onClose: () => void;
  onConfirm?: (stay: { arrival: string; departure: string }) => void;
  todayIso: string;
  chosenMonth: GuestCalendarMonth | null;
  onChooseMonth: (month: GuestCalendarMonth | null) => void;
  pickerYear: number;
  onPickerYearChange: (year: number) => void;
};

/** Shown the moment the home date picker opens, before its script is ready. */
export function HomeCalendarOpening({
  arrival,
  departure,
  focus,
  onClose,
  onConfirm,
  todayIso,
  chosenMonth,
  onChooseMonth,
  pickerYear,
  onPickerYearChange,
}: HomeCalendarOpeningProps) {
  const locale = useGuestLocale();
  const titleId = useId();
  const hintId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const choosingMonth = !chosenMonth;
  const year = chosenMonth?.year ?? Number(todayIso.slice(0, 4));
  const month = chosenMonth?.month ?? Number(todayIso.slice(5, 7));
  const days = choosingMonth ? [] : buildCalendarDays(year, month);

  useEffect(() => {
    const unlockPageScroll = lockPageScroll();
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      unlockPageScroll();
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div className="guest-stay-cal">
      <button
        aria-label={guestCopy(locale, "closeCalendar")}
        className="guest-stay-cal__backdrop"
        onClick={onClose}
        type="button"
      />
      <div
        aria-busy={choosingMonth ? undefined : true}
        aria-describedby={hintId}
        aria-labelledby={titleId}
        aria-modal="true"
        className="guest-stay-cal__sheet"
        role="dialog"
      >
        <div className="guest-stay-cal__grab" aria-hidden="true" />
        <header className="guest-stay-cal__header">
          <div className="guest-stay-cal__heading">
            <h2 id={titleId}>
              {choosingMonth
                ? guestCopy(locale, "chooseMonth")
                : focus === "arrival"
                  ? guestCopy(locale, "selectCheckIn")
                  : guestCopy(locale, "selectCheckOut")}
            </h2>
            <p className="guest-stay-cal__hint" id={hintId} role="status">
              {choosingMonth
                ? guestCopy(locale, "chooseMonthHint")
                : guestCopy(locale, "checkingNights")}
            </p>
          </div>
          <button
            aria-label={guestCopy(locale, "close")}
            className="guest-stay-cal__close button button--quiet"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        {choosingMonth ? (
          <GuestStayMonthList
            locale={locale}
            onChoose={onChooseMonth}
            onYearChange={onPickerYearChange}
            todayIso={todayIso}
            year={pickerYear}
          />
        ) : (
          <>
            <div className="guest-stay-cal__month-nav">
              <button
                aria-label={guestCopy(locale, "previousMonth")}
                className="guest-stay-cal__nav-btn"
                disabled
                type="button"
              >
                ‹
              </button>
              <p className="guest-stay-cal__month-label">
                {formatCalendarMonthLabel(year, month, locale)}
              </p>
              <button
                aria-label={guestCopy(locale, "nextMonth")}
                className="guest-stay-cal__nav-btn"
                disabled
                type="button"
              >
                ›
              </button>
            </div>

            <div className="guest-stay-cal__weekdays" aria-hidden="true">
              {guestWeekdays(locale).map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div
              aria-label={formatCalendarMonthLabel(year, month, locale)}
              className="guest-stay-cal__grid"
              role="grid"
            >
              {days.map((day) => {
                const past = day.iso < todayIso;
                const pending = day.inCurrentMonth && !past;
                const isArrival = day.iso === arrival;
                const isDeparture = day.iso === departure;
                const inRange =
                  Boolean(arrival) &&
                  Boolean(departure) &&
                  day.iso > arrival &&
                  day.iso < departure;
                const className = [
                  "guest-stay-cal__day",
                  day.inCurrentMonth ? "" : "guest-stay-cal__day--outside",
                  past ? "guest-stay-cal__day--past" : "",
                  pending ? "guest-stay-cal__day--pending" : "",
                  isArrival ? "guest-stay-cal__day--arrival" : "",
                  isDeparture ? "guest-stay-cal__day--departure" : "",
                  inRange ? "guest-stay-cal__day--range" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button
                    aria-disabled="true"
                    aria-label={
                      pending
                        ? `${day.date.getDate()}, ${guestCopy(locale, "checkingAvailability")}`
                        : String(day.date.getDate())
                    }
                    className={className}
                    data-selectable="false"
                    key={`${day.iso}-${day.inCurrentMonth ? "in" : "out"}`}
                    tabIndex={-1}
                    type="button"
                  >
                    <span className="guest-stay-cal__day-num">{day.date.getDate()}</span>
                    {pending ? (
                      <span
                        aria-hidden="true"
                        className="guest-stay-cal__day-mark guest-stay-cal__day-mark--pending"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <footer className="guest-stay-cal__footer">
          <p>
            {arrival && departure
              ? `${formatStayDate(arrival, locale)} → ${formatStayDate(departure, locale)}`
              : guestCopy(locale, "chooseStayDates")}
          </p>
          <button
            className="button button--primary guest-stay-cal__done"
            onClick={() => {
              if (onConfirm) {
                onConfirm({ arrival, departure });
                return;
              }
              onClose();
            }}
            type="button"
          >
            {guestCopy(locale, "done")}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
