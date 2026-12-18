"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import "@/app/guest-stay-calendar.css";
import {
  buildCalendarDays,
  formatCalendarMonthLabel,
} from "@/lib/calendar";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function formatStayDate(iso: string) {
  return new Intl.DateTimeFormat("en", {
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
};

/** Shown the moment the home date picker opens, before its script is ready. */
export function HomeCalendarOpening({
  arrival,
  departure,
  focus,
  onClose,
  onConfirm,
  todayIso,
}: HomeCalendarOpeningProps) {
  const titleId = useId();
  const hintId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const iso = focus === "departure" && departure ? departure : arrival || todayIso;
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const days = buildCalendarDays(year, month);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div className="guest-stay-cal">
      <button
        aria-label="Close calendar"
        className="guest-stay-cal__backdrop"
        onClick={onClose}
        type="button"
      />
      <div
        aria-busy="true"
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
              {focus === "arrival" ? "Select check-in" : "Select check-out"}
            </h2>
            <p className="guest-stay-cal__hint" id={hintId} role="status">
              Checking which nights are full…
            </p>
          </div>
          <button
            aria-label="Close"
            className="guest-stay-cal__close button button--quiet"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="guest-stay-cal__month-nav">
          <button
            aria-label="Previous month"
            className="guest-stay-cal__nav-btn"
            disabled
            type="button"
          >
            ‹
          </button>
          <p className="guest-stay-cal__month-label">
            {formatCalendarMonthLabel(year, month)}
          </p>
          <button
            aria-label="Next month"
            className="guest-stay-cal__nav-btn"
            disabled
            type="button"
          >
            ›
          </button>
        </div>

        <div className="guest-stay-cal__weekdays" aria-hidden="true">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div
          aria-label={formatCalendarMonthLabel(year, month)}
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
                    ? `${day.date.getDate()}, checking availability`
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

        <footer className="guest-stay-cal__footer">
          <p>
            {arrival && departure
              ? `${formatStayDate(arrival)} → ${formatStayDate(departure)}`
              : "Choose your stay dates"}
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
            Done
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
