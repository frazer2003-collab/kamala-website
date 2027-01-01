"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import { HomeCalendarOpening } from "@/components/home-calendar-opening";
import { useGuestLocale } from "@/components/guest-locale-provider";
import { getPropertyTodayIso } from "@/lib/calendar";
import type { GuestCalendarMonth } from "@/lib/guest-calendar-month";
import { guestCopy, guestDateError } from "@/lib/guest-site-copy";
import { lockPageScroll } from "@/lib/page-scroll-lock";
import {
  MAX_STAY_NIGHTS,
  MIN_STAY_NIGHTS,
  refreshStaleStayDates,
} from "@/lib/stay-dates";

const GuestStayCalendar = dynamic(
  () =>
    import("@/components/guest-stay-calendar").then(
      (module) => module.GuestStayCalendar,
    ),
  { ssr: false, loading: () => null },
);

const GUEST_DATES_BUSY_CLASS = "guest-dates-busy";

type HomeDateSearchProps = {
  arrival?: string;
  departure?: string;
  dateError?: boolean;
  openMonths?: readonly string[];
  searchLimitedMessage?: string | null;
};

function addIsoDays(iso: string, days: number) {
  const next = new Date(`${iso}T00:00:00`);
  next.setDate(next.getDate() + days);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
}

function formatSegmentDate(iso: string, locale: "en" | "th") {
  return new Intl.DateTimeFormat(locale === "th" ? "th" : "en", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}

function SearchDateSegment({
  disabled = false,
  id,
  label,
  locale,
  name,
  onOpen,
  value,
}: {
  disabled?: boolean;
  id: string;
  label: string;
  locale: "en" | "th";
  name: string;
  onOpen: () => void;
  value: string;
}) {
  return (
    <div className="search-bar__segment">
      <span className="search-bar__label" id={`${id}-label`}>
        {label}
      </span>
      <input name={name} type="hidden" value={value} />
      <span aria-hidden="true" className="search-bar__value" id={`${id}-value`}>
        {value ? formatSegmentDate(value, locale) : "—"}
      </span>
      <button
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-value`}
        className="search-bar__picker"
        disabled={disabled}
        id={id}
        onClick={onOpen}
        type="button"
      />
    </div>
  );
}

/** Client date form only — hero H1/lede are server-rendered above/below this form. */
export function HomeDateSearch({
  arrival,
  departure,
  dateError = false,
  openMonths = [],
  searchLimitedMessage = null,
}: HomeDateSearchProps) {
  const locale = useGuestLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const formId = useId();
  const [isPending, startTransition] = useTransition();
  const searchWasPending = useRef(false);
  const [overlayReady, setOverlayReady] = useState(false);
  const [calendarFocus, setCalendarFocus] = useState<"arrival" | "departure" | null>(
    null,
  );
  const [calendarLive, setCalendarLive] = useState(false);
  const [chosenMonth, setChosenMonth] = useState<GuestCalendarMonth | null>(null);
  const [pickerYear, setPickerYear] = useState(() =>
    Number(getPropertyTodayIso().slice(0, 4)),
  );
  const handleCalendarReady = useCallback(() => {
    setCalendarLive(true);
  }, []);
  const propertyToday = useMemo(() => getPropertyTodayIso(), []);
  const defaultArrival = arrival ?? propertyToday;
  const defaultDeparture =
    departure ?? (arrival ? addIsoDays(arrival, 1) : addIsoDays(propertyToday, 1));
  const [arrivalValue, setArrivalValue] = useState(defaultArrival);
  const [departureValue, setDepartureValue] = useState(defaultDeparture);

  useEffect(() => {
    setOverlayReady(true);
    void import("@/components/guest-stay-calendar");
  }, []);

  useEffect(() => {
    if (isPending) {
      searchWasPending.current = true;
      return;
    }
    if (!searchWasPending.current || window.location.hash !== "#rooms") {
      return;
    }
    searchWasPending.current = false;
    const rooms = document.getElementById("rooms");
    rooms?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }, [isPending]);

  useEffect(() => {
    if (!isPending) {
      return;
    }

    const root = document.documentElement;
    const main = document.querySelector("main.guest-site");
    const unlockPageScroll = lockPageScroll();

    root.classList.add(GUEST_DATES_BUSY_CLASS);
    main?.setAttribute("inert", "");

    return () => {
      root.classList.remove(GUEST_DATES_BUSY_CLASS);
      unlockPageScroll();
      main?.removeAttribute("inert");
    };
  }, [isPending]);

  useEffect(() => {
    const refreshed = refreshStaleStayDates(arrival, departure);
    if (!refreshed) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.set("arrival", refreshed.arrival);
    params.set("departure", refreshed.departure);
    params.delete("error");
    params.delete("lang");
    router.replace(`/?${params.toString()}`);
  }, [arrival, departure, router, searchParams]);

  useEffect(() => {
    const nextArrival = arrival ?? propertyToday;
    setArrivalValue(nextArrival);
    setDepartureValue(
      departure ?? (arrival ? addIsoDays(arrival, 1) : addIsoDays(propertyToday, 1)),
    );
  }, [arrival, departure, propertyToday]);

  function searchRooms(nextArrival: string, nextDeparture: string) {
    if (isPending || !nextArrival || !nextDeparture) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.set("arrival", nextArrival);
    params.set("departure", nextDeparture);
    params.delete("error");
    params.delete("lang");

    startTransition(() => {
      router.push(`/?${params.toString()}#rooms`);
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    searchRooms(
      String(formData.get("arrival") ?? ""),
      String(formData.get("departure") ?? ""),
    );
  }

  function confirmCalendar(stay: { arrival: string; departure: string }) {
    closeCalendar({ restoreFocus: false });
    searchRooms(stay.arrival, stay.departure);
  }

  const statusId = `${formId}-status`;
  const arrivalTriggerId = `${formId}-arrival`;
  const departureTriggerId = `${formId}-departure`;

  function closeCalendar({ restoreFocus = true } = {}) {
    const focusId =
      calendarFocus === "departure" ? departureTriggerId : arrivalTriggerId;
    setCalendarFocus(null);
    setCalendarLive(false);
    setChosenMonth(null);
    setPickerYear(Number(propertyToday.slice(0, 4)));
    if (!restoreFocus) {
      return;
    }
    queueMicrotask(() => {
      document.getElementById(focusId)?.focus();
    });
  }

  return (
    <>
      <form
        aria-busy={isPending}
        aria-describedby={isPending ? `${statusId} home-dates-label` : "home-dates-label"}
        aria-label={guestCopy(locale, "checkAvailability")}
        className={`search-bar search-bar--atmosphere${isPending ? " search-bar--pending" : ""}`}
        onSubmit={handleSubmit}
      >
        <div className="search-bar__fields">
          <SearchDateSegment
            disabled={isPending}
            id={arrivalTriggerId}
            label={guestCopy(locale, "checkIn")}
            locale={locale}
            name="arrival"
            onOpen={() => {
              setCalendarLive(false);
              setCalendarFocus("arrival");
            }}
            value={arrivalValue}
          />
          <div aria-hidden="true" className="search-bar__divider" />
          <SearchDateSegment
            disabled={isPending}
            id={departureTriggerId}
            label={guestCopy(locale, "checkOut")}
            locale={locale}
            name="departure"
            onOpen={() => {
              setCalendarLive(false);
              setCalendarFocus("departure");
            }}
            value={departureValue}
          />
        </div>
        <button
          aria-disabled={isPending}
          className="search-bar__submit button button--primary"
          disabled={isPending}
          type="submit"
        >
          <span className="search-bar__submit-label">
            {isPending ? guestCopy(locale, "checkingDates") : guestCopy(locale, "seeRooms")}
          </span>
        </button>
      </form>

      {dateError ? (
        <p className="form-message form-message--error hero-atmosphere__message" role="alert">
          {guestDateError(locale, MIN_STAY_NIGHTS, MAX_STAY_NIGHTS)}
        </p>
      ) : null}

      {searchLimitedMessage ? (
        <p className="form-message form-message--error hero-atmosphere__message" role="alert">
          {searchLimitedMessage}
        </p>
      ) : null}

      {calendarFocus && !calendarLive ? (
        <HomeCalendarOpening
          arrival={arrivalValue}
          chosenMonth={chosenMonth}
          openMonths={openMonths}
          departure={departureValue}
          focus={calendarFocus}
          onChooseMonth={setChosenMonth}
          onPickerYearChange={setPickerYear}
          pickerYear={pickerYear}
          onClose={closeCalendar}
          onConfirm={confirmCalendar}
          todayIso={propertyToday}
        />
      ) : null}

      {calendarFocus ? (
        <GuestStayCalendar
          arrival={arrivalValue}
          chosenMonth={chosenMonth}
          openMonths={openMonths}
          departure={departureValue}
          focus={calendarFocus}
          monthFirst
          skipEnterAnimation
          onPickerYearChange={setPickerYear}
          pickerYear={pickerYear}
          onChange={({ arrival: nextArrival, departure: nextDeparture }) => {
            setArrivalValue(nextArrival);
            setDepartureValue(nextDeparture);
          }}
          onChooseMonth={setChosenMonth}
          onClose={closeCalendar}
          onConfirm={confirmCalendar}
          onReady={handleCalendarReady}
          todayIso={propertyToday}
        />
      ) : null}

      {overlayReady && isPending
        ? createPortal(
            <div
              aria-labelledby={statusId}
              aria-modal="true"
              className="guest-dates-busy-overlay"
              role="alertdialog"
            >
              <p
                className="guest-dates-busy-overlay__label"
                id={statusId}
                role="status"
                aria-live="assertive"
              >
                {guestCopy(locale, "checkingRooms")}
              </p>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
