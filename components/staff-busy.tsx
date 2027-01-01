"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { usePathname, useSearchParams } from "next/navigation";
import { useStaffLocale } from "@/components/staff-locale";
import { formatCalendarMonthLabel, parseCalendarMonth } from "@/lib/calendar";
import type { StaffLocale } from "@/lib/staff-i18n";
/** Full-screen cover after a short wait — bar shows immediately. */
const COVER_AFTER_MS = 280;
const NAV_SAFETY_MS = 12_000;

type StaffBusyContextValue = {
  busy: boolean;
  message: string;
  startBusy: (message?: string) => void;
  endBusy: () => void;
  withBusy: <T>(work: Promise<T>, message?: string) => Promise<T>;
};

const StaffBusyContext = createContext<StaffBusyContextValue | null>(null);

export function useStaffBusy() {
  const value = useContext(StaffBusyContext);
  if (!value) {
    throw new Error("useStaffBusy must be used within StaffBusyProvider");
  }
  return value;
}

/** Safe for upload helpers that may render outside the shell in tests. */
export function useOptionalStaffBusy() {
  return useContext(StaffBusyContext);
}

function messageForStaffUrl(url: URL, t: (key: string) => string, locale: StaffLocale) {
  const path = url.pathname;
  if (path.startsWith("/staff/calendar")) {
    const month = url.searchParams.get("month");
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const { year, month: monthNum } = parseCalendarMonth(month);
      return t("busy.openingMonth").replace(
        "{month}",
        formatCalendarMonthLabel(year, monthNum, locale),
      );
    }
    return t("busy.openingCalendar");
  }
  if (path.startsWith("/staff/reservations")) {
    return t("busy.openingReservations");
  }
  if (path.startsWith("/staff/sold")) {
    return t("busy.openingFinance");
  }
  if (path.startsWith("/staff/expenses")) {
    return t("busy.openingExpenses");
  }
  if (path.startsWith("/staff/settings/rooms")) {
    return t("busy.openingRooms");
  }
  if (path.startsWith("/staff/settings/tours")) {
    return t("busy.openingTours");
  }
  if (path.startsWith("/staff/settings/users")) {
    return t("busy.openingUsers");
  }
  if (path.startsWith("/staff/settings")) {
    return t("busy.openingSettings");
  }
  if (path.startsWith("/staff/promotions")) {
    return t("busy.openingDiscounts");
  }
  if (path.startsWith("/staff/gallery")) {
    return t("busy.openingGallery");
  }
  if (path === "/staff" || path === "/staff/" || path.startsWith("/staff/home")) {
    return t("busy.openingHome");
  }
  if (path.startsWith("/staff/transfers")) {
    return t("busy.openingTransfers");
  }
  return t("busy.openingPage");
}

export function StaffBusyProvider({ children }: { children: ReactNode }) {
  const { t } = useStaffLocale();
  const defaultMessage = t("busy.working");
  const stackRef = useRef<string[]>([]);
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState(defaultMessage);

  const syncFromStack = useCallback(() => {
    const nextCount = stackRef.current.length;
    setCount(nextCount);
    setMessage(
      nextCount > 0
        ? (stackRef.current[nextCount - 1] ?? defaultMessage)
        : defaultMessage,
    );
  }, [defaultMessage]);

  const startBusy = useCallback(
    (nextMessage = defaultMessage) => {
      stackRef.current.push(nextMessage.trim() || defaultMessage);
      syncFromStack();
    },
    [defaultMessage, syncFromStack],
  );

  const endBusy = useCallback(() => {
    if (stackRef.current.length === 0) {
      return;
    }
    stackRef.current.pop();
    syncFromStack();
  }, [syncFromStack]);

  const withBusy = useCallback(
    async <T,>(work: Promise<T>, nextMessage?: string) => {
      startBusy(nextMessage);
      try {
        return await work;
      } finally {
        endBusy();
      }
    },
    [endBusy, startBusy],
  );

  const value = useMemo(
    () => ({
      busy: count > 0,
      message,
      startBusy,
      endBusy,
      withBusy,
    }),
    [count, endBusy, message, startBusy, withBusy],
  );

  useEffect(() => {
    document.documentElement.classList.toggle("staff-busy", count > 0);
    return () => {
      document.documentElement.classList.remove("staff-busy");
    };
  }, [count]);

  return (
    <StaffBusyContext.Provider value={value}>{children}</StaffBusyContext.Provider>
  );
}

export function StaffBusyOverlay() {
  const { busy, message } = useStaffBusy();
  const [showCover, setShowCover] = useState(false);

  useEffect(() => {
    if (!busy) {
      setShowCover(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowCover(true);
    }, COVER_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [busy]);

  if (!busy) {
    return null;
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="staff-progress"
        data-cover={showCover ? "true" : "false"}
      >
        <div className="staff-progress__bar" />
      </div>
      <span className="sr-only" aria-live="polite" role="status">
        {message}
      </span>
      {showCover ? (
        <div
          aria-busy="true"
          aria-live="polite"
          className="staff-busy-overlay"
          role="status"
        >
          <span aria-hidden="true" className="staff-busy-overlay__spinner" />
          <p className="staff-busy-overlay__label">{message}</p>
        </div>
      ) : null}
    </>
  );
}

function isStaffPageNavigation(anchor: HTMLAnchorElement) {
  if (anchor.target && anchor.target !== "_self") {
    return false;
  }
  if (anchor.hasAttribute("download")) {
    return false;
  }

  const rawHref = anchor.getAttribute("href");
  if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:")) {
    return false;
  }

  let next: URL;
  try {
    next = new URL(anchor.href);
  } catch {
    return false;
  }

  if (next.origin !== window.location.origin) {
    return false;
  }
  if (!next.pathname.startsWith("/staff")) {
    return false;
  }
  if (next.pathname === "/staff/login") {
    return false;
  }

  const current = new URL(window.location.href);
  if (next.pathname === current.pathname && next.search === current.search) {
    return false;
  }

  return true;
}

/** Soft progress while Next.js navigates between staff pages / query changes. */
function StaffNavBusyListener() {
  const { startBusy, endBusy } = useStaffBusy();
  const { t, locale } = useStaffLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const navigatingRef = useRef(false);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearNavBusy = useCallback(() => {
    if (!navigatingRef.current) {
      return;
    }
    navigatingRef.current = false;
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    endBusy();
  }, [endBusy]);

  const beginNavBusy = useCallback(
    (message: string) => {
      if (navigatingRef.current) {
        return;
      }
      navigatingRef.current = true;
      startBusy(message);
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
      safetyTimerRef.current = setTimeout(() => {
        clearNavBusy();
      }, NAV_SAFETY_MS);
    },
    [clearNavBusy, startBusy],
  );

  useEffect(() => {
    clearNavBusy();
  }, [pathname, search, clearNavBusy]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }
      if (!isStaffPageNavigation(anchor)) {
        return;
      }

      beginNavBusy(messageForStaffUrl(new URL(anchor.href), t, locale));
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
      if (navigatingRef.current) {
        navigatingRef.current = false;
        endBusy();
      }
    };
  }, [beginNavBusy, endBusy, locale, t]);

  return null;
}

/**
 * Instant progress on every staff form submit. Cleared on navigation or
 * when a FormBusyBridge sees pending finish (via endBusy).
 */
function StaffFormSubmitListener() {
  const { startBusy, endBusy } = useStaffBusy();
  const { t } = useStaffLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const holdingRef = useRef(false);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const release = useCallback(() => {
    if (!holdingRef.current) {
      return;
    }
    holdingRef.current = false;
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    endBusy();
  }, [endBusy]);

  useEffect(() => {
    release();
  }, [pathname, search, release]);

  useEffect(() => {
    function onSubmit(event: Event) {
      if (event.defaultPrevented) {
        return;
      }
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) {
        return;
      }
      if (!form.closest(".staff-shell, .staff-login-shell")) {
        return;
      }
      // Desk micro-actions: button-level pending only (see DeskQuietForm).
      if (form.dataset.busy === "quiet") {
        return;
      }
      if (holdingRef.current) {
        return;
      }
      holdingRef.current = true;
      const custom = form.dataset.busyMessage?.trim();
      startBusy(custom || t("common.saving"));
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
      safetyTimerRef.current = setTimeout(() => {
        release();
      }, NAV_SAFETY_MS);
    }

    function onFormSettled() {
      release();
    }

    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("staff-form-settled", onFormSettled);
    return () => {
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("staff-form-settled", onFormSettled);
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
      if (holdingRef.current) {
        holdingRef.current = false;
        endBusy();
      }
    };
  }, [endBusy, release, startBusy, t]);

  return null;
}

/**
 * Mount inside staff `<form action={…}>`.
 * Does not start a second busy hold (submit listener owns that).
 * When pending clears without a navigation, notifies the submit listener.
 */
export function StaffFormBusyBridge({
  message,
}: {
  message?: string;
}) {
  const { t } = useStaffLocale();
  const busyMessage = message ?? t("common.saving");
  const { pending } = useFormStatus();
  const busy = useOptionalStaffBusy();
  const wasPending = useRef(false);
  const startedLocally = useRef(false);

  useEffect(() => {
    if (!busy) {
      return;
    }

    if (pending && !wasPending.current) {
      wasPending.current = true;
      if (!document.documentElement.classList.contains("staff-busy")) {
        busy.startBusy(busyMessage);
        startedLocally.current = true;
      }
    } else if (!pending && wasPending.current) {
      wasPending.current = false;
      if (startedLocally.current) {
        busy.endBusy();
        startedLocally.current = false;
      } else {
        document.dispatchEvent(new Event("staff-form-settled"));
      }
    }
  }, [busy, busyMessage, pending]);

  useEffect(() => {
    return () => {
      if (startedLocally.current && busy) {
        busy.endBusy();
        startedLocally.current = false;
      }
    };
  }, [busy]);

  return null;
}

/** Drive progress from `useActionState` pending or local upload flags. */
export function StaffBusyEffect({
  active,
  message,
}: {
  active: boolean;
  message?: string;
}) {
  const { t } = useStaffLocale();
  const busyMessage = message ?? t("busy.working");
  const busy = useOptionalStaffBusy();
  const wasActive = useRef(false);

  useEffect(() => {
    if (!busy) {
      return;
    }

    if (active && !wasActive.current) {
      busy.startBusy(busyMessage);
      wasActive.current = true;
    } else if (!active && wasActive.current) {
      busy.endBusy();
      wasActive.current = false;
    }
  }, [active, busy, busyMessage]);

  useEffect(() => {
    return () => {
      if (wasActive.current && busy) {
        busy.endBusy();
        wasActive.current = false;
      }
    };
  }, [busy]);

  return null;
}

export function StaffBusyRoot({ children }: { children: ReactNode }) {
  return (
    <StaffBusyProvider>
      {children}
      <Suspense fallback={null}>
        <StaffNavBusyListener />
        <StaffFormSubmitListener />
      </Suspense>
      <StaffBusyOverlay />
    </StaffBusyProvider>
  );
}
