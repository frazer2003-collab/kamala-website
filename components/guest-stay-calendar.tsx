"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import "@/app/guest-stay-calendar.css";
import {
  buildCalendarDays,
  formatCalendarMonthLabel,
  getPropertyTodayIso,
  shiftCalendarMonth,
} from "@/lib/calendar";
import {
  guestCalendarNightView,
  guestCalendarStatusHint,
} from "@/lib/guest-calendar-day";
import {
  guestCalendarMonthWindow,
  type GuestCalendarMonth,
} from "@/lib/guest-calendar-month";
import {
  applyGuestStayDayClick,
  guestStayPickIsComplete,
} from "@/lib/guest-stay-calendar-pick";
import type { GuestNightStatus } from "@/lib/guest-night-availability-shared";
import { guestNightAvailabilityLatestIso } from "@/lib/guest-night-availability-shared";
import { GuestStayMonthList } from "@/components/guest-stay-month-list";
import { useGuestLocale } from "@/components/guest-locale-provider";
import { guestCopy, guestWeekdays } from "@/lib/guest-site-copy";
import { lockPageScroll } from "@/lib/page-scroll-lock";
import { MAX_STAY_NIGHTS } from "@/lib/stay-dates";

function addIsoDays(iso: string, days: number) {
  const next = new Date(`${iso}T00:00:00`);
  next.setDate(next.getDate() + days);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
}

type NightMap = Record<string, GuestNightStatus>;

type GuestStayCalendarProps = {
  arrival: string;
  departure: string;
  focus: "arrival" | "departure";
  onClose: () => void;
  /** Home date search: Done checks these dates and shows rooms. Other screens only close. */
  onConfirm?: (stay: { arrival: string; departure: string }) => void;
  onChange: (next: { arrival: string; departure: string }) => void;
  todayIso?: string;
  /** Night-availability endpoint; `from` and `to` are appended. Defaults to the whole property. */
  availabilityUrl?: string;
  /** Hint shown while choosing check-in. */
  fullHint?: string;
  /** Stop check-out at the first Full night so the whole stay is bookable. */
  blockFullRanges?: boolean;
  /** Fires once the picker is on screen, including while nights are still loading. */
  onReady?: () => void;
  /** Home: ask for a month first, then load only that month. */
  monthFirst?: boolean;
  chosenMonth?: GuestCalendarMonth | null;
  onChooseMonth?: (month: GuestCalendarMonth | null) => void;
  pickerYear?: number;
  onPickerYearChange?: (year: number) => void;
  /** Skip the open animation when this picker replaces the instant opening shell. */
  skipEnterAnimation?: boolean;
  /** Months staff opened for guest home bookings. Missing months stay closed. */
  openMonths?: readonly string[];
};

const DEFAULT_AVAILABILITY_URL = "/api/guest/night-availability";

type CacheEntry = {
  status: "ok" | "verify-failed";
  nights: NightMap;
  fetchedAt: number;
};

const nightCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60_000;

function parseMonthFromIso(iso: string) {
  return {
    year: Number(iso.slice(0, 4)),
    month: Number(iso.slice(5, 7)),
  };
}

async function fetchNightWindow(
  source: string,
  from: string,
  to: string,
  cacheKey: string,
): Promise<CacheEntry> {
  const cached = nightCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const separator = source.includes("?") ? "&" : "?";
  const response = await fetch(
    `${source}${separator}from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );
  if (!response.ok) {
    const failed: CacheEntry = {
      status: "verify-failed",
      nights: {},
      fetchedAt: Date.now(),
    };
    nightCache.set(cacheKey, failed);
    return failed;
  }

  const data = (await response.json()) as {
    status?: "ok" | "verify-failed";
    nights?: NightMap;
  };
  const entry: CacheEntry = {
    status: data.status === "ok" ? "ok" : "verify-failed",
    nights: data.nights ?? {},
    fetchedAt: Date.now(),
  };
  nightCache.set(cacheKey, entry);
  return entry;
}

export function GuestStayCalendar({
  arrival,
  departure,
  focus,
  onClose,
  onConfirm,
  onChange,
  todayIso: todayProp,
  availabilityUrl = DEFAULT_AVAILABILITY_URL,
  fullHint,
  blockFullRanges = false,
  onReady,
  monthFirst = false,
  chosenMonth = null,
  onChooseMonth,
  pickerYear: pickerYearProp,
  onPickerYearChange,
  skipEnterAnimation = false,
  openMonths = [],
}: GuestStayCalendarProps) {
  const locale = useGuestLocale();
  const resolvedFullHint = fullHint ?? guestCopy(locale, "fullHint");
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const todayIso = todayProp ?? getPropertyTodayIso();
  const fallbackMonth = parseMonthFromIso(
    focus === "departure" && departure ? departure : arrival || todayIso,
  );
  const [localVisible, setLocalVisible] = useState(fallbackMonth);
  const [draftArrival, setDraftArrival] = useState(arrival);
  const [draftDeparture, setDraftDeparture] = useState(departure);
  const [picking, setPicking] = useState<"arrival" | "departure">(
    focus === "departure" && arrival ? "departure" : "arrival",
  );
  const [nights, setNights] = useState<NightMap>({});
  const [loadStatus, setLoadStatus] = useState<
    "loading" | "ok" | "verify-failed"
  >("loading");
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const mounted = typeof document !== "undefined";
  const choosingMonth = monthFirst && !chosenMonth;
  const visible = monthFirst && chosenMonth ? chosenMonth : localVisible;
  const displayLoadStatus = choosingMonth ? "idle" : loadStatus;
  const [localPickerYear, setLocalPickerYear] = useState(
    chosenMonth?.year ?? Number(todayIso.slice(0, 4)),
  );
  const pickerYear = pickerYearProp ?? localPickerYear;

  function setPickerYear(year: number) {
    setLocalPickerYear(year);
    onPickerYearChange?.(year);
  }

  useLayoutEffect(() => {
    onReady?.();
  }, [onReady]);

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

  useEffect(() => {
    if (choosingMonth) {
      return;
    }

    let cancelled = false;
    const { from, to } = guestCalendarMonthWindow({
      year: visible.year,
      month: visible.month,
      todayIso,
      includeNextMonth: !monthFirst,
    });
    const cacheKey = `${availabilityUrl}|${from}|${to}`;

    fetchNightWindow(availabilityUrl, from, to, cacheKey).then((entry) => {
      if (cancelled) {
        return;
      }
      setNights((prev) => ({ ...prev, ...entry.nights }));
      setLoadStatus(entry.status);
    });

    return () => {
      cancelled = true;
    };
  }, [
    choosingMonth,
    visible.year,
    visible.month,
    todayIso,
    availabilityUrl,
    monthFirst,
  ]);

  const days = useMemo(
    () => buildCalendarDays(visible.year, visible.month),
    [visible.year, visible.month],
  );

  const maxDeparture = draftArrival
    ? addIsoDays(draftArrival, MAX_STAY_NIGHTS)
    : addIsoDays(todayIso, MAX_STAY_NIGHTS);

  const earliestMonth = parseMonthFromIso(todayIso);
  const canGoPrev =
    visible.year > earliestMonth.year ||
    (visible.year === earliestMonth.year && visible.month > earliestMonth.month);

  const latestIso = guestNightAvailabilityLatestIso(todayIso);
  const latestMonth = parseMonthFromIso(latestIso);
  const canGoNext =
    visible.year < latestMonth.year ||
    (visible.year === latestMonth.year && visible.month < latestMonth.month);

  const firstFullNightFrom = useCallback(
    (fromIso: string) => {
      if (!blockFullRanges || displayLoadStatus === "verify-failed" || !fromIso) {
        return null;
      }
      return (
        Object.keys(nights)
          .filter((iso) => iso >= fromIso && nights[iso] === "full")
          .sort()[0] ?? null
      );
    },
    [blockFullRanges, displayLoadStatus, nights],
  );
  const firstFullAfterArrival = firstFullNightFrom(draftArrival);
  const stayComplete = guestStayPickIsComplete(draftArrival, draftDeparture);

  function commit(nextArrival: string, nextDeparture: string) {
    setDraftArrival(nextArrival);
    setDraftDeparture(nextDeparture);
    onChange({ arrival: nextArrival, departure: nextDeparture });
  }

  function chooseMonth(next: GuestCalendarMonth) {
    setLocalVisible(next);
    setPickerYear(next.year);
    setLoadStatus("loading");
    setStatusNote(null);
    onChooseMonth?.(next);
  }

  function showMonthList() {
    setStatusNote(null);
    setPickerYear(visible.year);
    onChooseMonth?.(null);
  }

  function shiftVisibleMonth(delta: number) {
    const next = shiftCalendarMonth(visible.year, visible.month, delta);
    setLocalVisible(next);
    setLoadStatus("loading");
  }

  function handleDayClick(iso: string, selectable: boolean, full: boolean) {
    if (!selectable) {
      if (full) {
        setStatusNote(guestCopy(locale, "nightFull"));
      }
      return;
    }

    setStatusNote(null);

    const next = applyGuestStayDayClick(
      {
        arrival: draftArrival,
        departure: draftDeparture,
        picking,
      },
      iso,
    );
    commit(next.arrival, next.departure);
    setPicking(next.picking);
  }

  function dayState(iso: string, inCurrentMonth: boolean) {
    const past = iso < todayIso;
    const beyondHorizon = iso > latestIso;
    const view = guestCalendarNightView({
      inCurrentMonth,
      past,
      night: nights[iso],
      loadStatus: displayLoadStatus,
    });
    const full = view.full;
    const pending = view.pending;
    const isArrival = iso === draftArrival;
    const isDeparture = iso === draftDeparture;
    const inRange =
      Boolean(draftArrival) &&
      Boolean(draftDeparture) &&
      iso > draftArrival &&
      iso < draftDeparture;

    let selectable = inCurrentMonth && !past && !pending && !beyondHorizon;
    if (picking === "arrival") {
      selectable = selectable && !full;
      if (isArrival) {
        // Keep the chosen check-in tappable so a second tap can confirm it.
        selectable = true;
      }
    } else if (isArrival) {
      // Keep check-in tappable so it can be changed while choosing check-out.
      selectable = true;
    } else if (iso < draftArrival) {
      // Allow restarting the range from an earlier open night.
      selectable = selectable && !full;
    } else {
      selectable =
        selectable &&
        iso <= maxDeparture &&
        (!firstFullAfterArrival || iso <= firstFullAfterArrival);
      // Checkout morning may land on a "full" night cell — still allow it.
      if (
        inCurrentMonth &&
        !past &&
        iso === addIsoDays(latestIso, 1) &&
        iso <= maxDeparture
      ) {
        selectable = true;
      }
    }

    const showFullMark = full && !isArrival && !isDeparture && !beyondHorizon;
    const fullBlocked = showFullMark && !selectable;

    return {
      past,
      beyondHorizon,
      full,
      fullBlocked,
      showFullMark,
      pending,
      isArrival,
      isDeparture,
      inRange,
      selectable,
      isToday: iso === todayIso,
    };
  }

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div
      className={`guest-stay-cal${skipEnterAnimation ? " guest-stay-cal--settled" : ""}`}
    >
      <button
        aria-label={guestCopy(locale, "closeCalendar")}
        className="guest-stay-cal__backdrop"
        onClick={onClose}
        type="button"
      />
      <div
        aria-busy={displayLoadStatus === "loading"}
        aria-labelledby={titleId}
        aria-modal="true"
        className="guest-stay-cal__sheet"
        ref={panelRef}
        role="dialog"
      >
        <div className="guest-stay-cal__grab" aria-hidden="true" />
        <header className="guest-stay-cal__header">
          <div className="guest-stay-cal__heading">
            <h2 id={titleId}>
              {choosingMonth
                ? guestCopy(locale, "chooseMonth")
                : picking === "arrival"
                  ? guestCopy(locale, "selectCheckIn")
                  : guestCopy(locale, "selectCheckOut")}
            </h2>
            <p
              className={`guest-stay-cal__hint${statusNote ? " guest-stay-cal__hint--alert" : ""}`}
              aria-live="polite"
            >
              {guestCalendarStatusHint({
                statusNote,
                loadStatus: displayLoadStatus,
                picking,
                fullHint:
                  draftArrival && !draftDeparture
                    ? guestCopy(locale, "changeCheckInHint")
                    : resolvedFullHint,
                departureHint:
                  draftArrival && !draftDeparture
                    ? guestCopy(locale, "changeConfirmedCheckInHint")
                    : guestCopy(locale, "departureFullHint"),
                loadingHint: guestCopy(locale, "checkingNights"),
                unavailableHint: guestCopy(locale, "nightsUnavailable"),
                monthHint: guestCopy(locale, "chooseMonthHint"),
              })}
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
            openMonths={openMonths}
            locale={locale}
            onChoose={chooseMonth}
            onYearChange={setPickerYear}
            todayIso={todayIso}
            year={pickerYear}
          />
        ) : (
          <>
            {monthFirst ? (
              <div className="guest-stay-cal__month-nav guest-stay-cal__month-nav--back">
                <button
                  aria-label={guestCopy(locale, "chooseMonth")}
                  className="guest-stay-cal__month-label guest-stay-cal__month-label--button"
                  onClick={showMonthList}
                  type="button"
                >
                  <span aria-hidden="true" className="guest-stay-cal__month-back">
                    ‹
                  </span>
                  {formatCalendarMonthLabel(visible.year, visible.month, locale)}
                </button>
              </div>
            ) : (
              <div className="guest-stay-cal__month-nav">
                <button
                  aria-label={guestCopy(locale, "previousMonth")}
                  className="guest-stay-cal__nav-btn"
                  disabled={!canGoPrev}
                  onClick={() => shiftVisibleMonth(-1)}
                  type="button"
                >
                  ‹
                </button>
                <p className="guest-stay-cal__month-label">
                  {formatCalendarMonthLabel(visible.year, visible.month, locale)}
                </p>
                <button
                  aria-label={guestCopy(locale, "nextMonth")}
                  className="guest-stay-cal__nav-btn"
                  disabled={!canGoNext}
                  onClick={() => shiftVisibleMonth(1)}
                  type="button"
                >
                  ›
                </button>
              </div>
            )}

            <div className="guest-stay-cal__weekdays" aria-hidden="true">
              {guestWeekdays(locale).map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div
              aria-busy={displayLoadStatus === "loading"}
              className="guest-stay-cal__grid"
              role="grid"
              aria-label={formatCalendarMonthLabel(
                visible.year,
                visible.month,
                locale,
              )}
            >
              {days.map((day) => {
                const state = dayState(day.iso, day.inCurrentMonth);
                const labelDate = new Intl.DateTimeFormat(
                  locale === "th" ? "th" : "en",
                  {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  },
                ).format(day.date);

                let ariaLabel = labelDate;
                if (state.pending) {
                  ariaLabel = `${labelDate}, ${guestCopy(locale, "checkingAvailability")}`;
                } else if (state.full) {
                  ariaLabel = `${labelDate}, ${guestCopy(locale, "fullyBooked")}`;
                } else if (state.past) {
                  ariaLabel = `${labelDate}, ${locale === "th" ? "ผ่านมาแล้ว" : "past"}`;
                } else if (state.beyondHorizon) {
                  ariaLabel = `${labelDate}, ${locale === "th" ? "จองไม่ได้" : "not bookable"}`;
                }
                if (state.isArrival) {
                  ariaLabel = `${ariaLabel}, ${guestCopy(locale, "checkIn")}`;
                }
                if (state.isDeparture) {
                  ariaLabel = `${ariaLabel}, ${guestCopy(locale, "checkOut")}`;
                }

                const className = [
                  "guest-stay-cal__day",
                  day.inCurrentMonth ? "" : "guest-stay-cal__day--outside",
                  state.fullBlocked ? "guest-stay-cal__day--full" : "",
                  state.showFullMark && !state.fullBlocked
                    ? "guest-stay-cal__day--full-soft"
                    : "",
                  (state.past || state.beyondHorizon) &&
                  !state.isArrival &&
                  !state.isDeparture
                    ? "guest-stay-cal__day--past"
                    : "",
                  state.isToday ? "guest-stay-cal__day--today" : "",
                  state.isArrival ? "guest-stay-cal__day--arrival" : "",
                  state.isDeparture ? "guest-stay-cal__day--departure" : "",
                  state.inRange ? "guest-stay-cal__day--range" : "",
                  state.pending ? "guest-stay-cal__day--pending" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button
                    aria-disabled={!state.selectable}
                    aria-label={ariaLabel}
                    aria-pressed={state.isArrival || state.isDeparture}
                    className={className}
                    data-selectable={state.selectable ? "true" : "false"}
                    key={`${day.iso}-${day.inCurrentMonth ? "in" : "out"}`}
                    onClick={() =>
                      handleDayClick(day.iso, state.selectable, state.full)
                    }
                    type="button"
                  >
                    <span className="guest-stay-cal__day-num">
                      {day.date.getDate()}
                    </span>
                    {state.pending ? (
                      <span
                        aria-hidden="true"
                        className="guest-stay-cal__day-mark guest-stay-cal__day-mark--pending"
                      />
                    ) : state.showFullMark ? (
                      <span
                        aria-hidden="true"
                        className="guest-stay-cal__day-mark"
                      >
                        {guestCopy(locale, "calendarFull")}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <footer className="guest-stay-cal__footer">
          <p>
            {draftArrival && draftDeparture
              ? `${new Intl.DateTimeFormat(locale === "th" ? "th" : "en", { month: "short", day: "numeric" }).format(new Date(`${draftArrival}T00:00:00`))} → ${new Intl.DateTimeFormat(locale === "th" ? "th" : "en", { month: "short", day: "numeric" }).format(new Date(`${draftDeparture}T00:00:00`))}`
              : draftArrival
                ? `${new Intl.DateTimeFormat(locale === "th" ? "th" : "en", { month: "short", day: "numeric" }).format(new Date(`${draftArrival}T00:00:00`))} → —`
                : guestCopy(locale, "chooseStayDates")}
          </p>
          <button
            className="button button--primary guest-stay-cal__done"
            disabled={!stayComplete}
            onClick={() => {
              if (!stayComplete) {
                return;
              }
              if (onConfirm) {
                onConfirm({ arrival: draftArrival, departure: draftDeparture });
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
