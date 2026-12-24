"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  updateGuestBookingMonth,
  type StaffAvailabilityState,
} from "@/app/staff/availability-actions";
import { StaffBusyEffect, StaffFormBusyBridge } from "@/components/staff-busy";
import {
  guestCalendarMonthIsSelectable,
  guestCalendarYearBounds,
  listGuestCalendarYearMonths,
} from "@/lib/guest-calendar-month";
import {
  guestBookingMonthIsClosed,
  guestBookingMonthKey,
} from "@/lib/guest-booking-months";

type StaffAvailabilityMonthsProps = {
  todayIso: string;
  closedMonths: string[];
  canWrite: boolean;
};

const initialState: StaffAvailabilityState = {};

function formatMonthName(year: number, month: number) {
  return new Intl.DateTimeFormat("en-GB", { month: "long" }).format(
    new Date(year, month - 1, 1),
  );
}

export function StaffAvailabilityMonths({
  todayIso,
  closedMonths,
  canWrite,
}: StaffAvailabilityMonthsProps) {
  const router = useRouter();
  const { minYear, maxYear } = guestCalendarYearBounds(todayIso);
  const years = [minYear, maxYear];
  const [state, formAction, pending] = useActionState(
    updateGuestBookingMonth,
    initialState,
  );

  useEffect(() => {
    if (!pending && state.success) {
      router.refresh();
    }
  }, [pending, router, state.success]);

  return (
    <div className="staff-availability">
      <StaffBusyEffect active={pending} message="Saving month…" />
      <p
        className={[
          "staff-availability__status",
          state.error ? "staff-availability__status--error" : "",
          state.success && !pending ? "staff-availability__status--saved" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        role={state.error ? "alert" : "status"}
        aria-live="polite"
      >
        {pending
          ? "Saving…"
          : state.error
            ? state.error
            : state.success
              ? state.success
              : "Open months are the ones guests can pick on the home date search."}
      </p>

      {years.map((year) => (
        <section
          aria-labelledby={`availability-year-${year}`}
          className="staff-settings-card"
          key={year}
        >
          <h2 id={`availability-year-${year}`}>{year}</h2>
          <div className="staff-availability__months">
            {listGuestCalendarYearMonths(year).map((entry) => {
              const key = guestBookingMonthKey(entry.year, entry.month);
              const inHorizon = guestCalendarMonthIsSelectable(entry, todayIso);
              const isClosed = guestBookingMonthIsClosed(entry, closedMonths);
              const isOpen = inHorizon && !isClosed;
              const label = formatMonthName(entry.year, entry.month);
              const status = !inHorizon ? "Past" : isOpen ? "Open" : "Closed";
              const nextOpen = !isOpen;

              return (
                <form action={formAction} key={key}>
                  <StaffFormBusyBridge />
                  <input name="month" type="hidden" value={key} />
                  <input name="open" type="hidden" value={nextOpen ? "1" : "0"} />
                  <button
                    aria-pressed={inHorizon ? isOpen : undefined}
                    className={[
                      "staff-availability__month",
                      isOpen ? "staff-availability__month--open" : "",
                      inHorizon && isClosed ? "staff-availability__month--closed" : "",
                      !inHorizon ? "staff-availability__month--past" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    disabled={!canWrite || !inHorizon || pending}
                    type="submit"
                  >
                    <span className="staff-availability__month-name">{label}</span>
                    <span className="staff-availability__month-state">{status}</span>
                  </button>
                </form>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
