import type { GuestNightStatus } from "@/lib/guest-night-availability-shared";

export type GuestCalendarLoadStatus = "idle" | "loading" | "ok" | "verify-failed";

/** What a home-calendar day may claim before and after night availability arrives. */
export function guestCalendarNightView({
  inCurrentMonth,
  past,
  night,
  loadStatus,
}: {
  inCurrentMonth: boolean;
  past: boolean;
  night: GuestNightStatus | undefined;
  loadStatus: GuestCalendarLoadStatus;
}): { pending: boolean; full: boolean } {
  const known = night === "open" || night === "full";
  const pending = loadStatus === "loading" && inCurrentMonth && !past && !known;
  return {
    pending,
    full: night === "full" && !pending,
  };
}

export function guestCalendarStatusHint({
  statusNote,
  loadStatus,
  picking,
  fullHint,
  departureHint,
  loadingHint = "Checking which nights are full…",
  unavailableHint = "Could not check which nights are full. You can still choose dates.",
  monthHint = "Pick a month to see which nights are open.",
}: {
  statusNote: string | null;
  loadStatus: GuestCalendarLoadStatus;
  picking: "arrival" | "departure";
  fullHint: string;
  departureHint: string;
  loadingHint?: string;
  unavailableHint?: string;
  monthHint?: string;
}) {
  if (statusNote) {
    return statusNote;
  }
  if (loadStatus === "idle") {
    return monthHint;
  }
  if (loadStatus === "loading") {
    return loadingHint;
  }
  if (loadStatus === "verify-failed") {
    return unavailableHint;
  }
  return picking === "arrival" ? fullHint : departureHint;
}
