"use server";

import { revalidatePath } from "next/cache";
import { requireStaffCalendarWrite } from "@/lib/staff-auth";
import { getPropertyTodayIso } from "@/lib/calendar";
import { guestCalendarMonthIsSelectable } from "@/lib/guest-calendar-month";
import {
  getGuestClosedBookingMonths,
  saveGuestClosedBookingMonths,
} from "@/lib/guest-booking-months-store";
import {
  isGuestBookingMonthKey,
  toggleGuestClosedBookingMonth,
} from "@/lib/guest-booking-months";
import {
  PUBLIC_CACHE_TAGS,
  revalidatePublicCache,
} from "@/lib/public-cache";

export type StaffAvailabilityState = {
  error?: string;
  success?: string;
};

export async function updateGuestBookingMonth(
  _prevState: StaffAvailabilityState,
  formData: FormData,
): Promise<StaffAvailabilityState> {
  await requireStaffCalendarWrite();

  const monthKey = String(formData.get("month") ?? "").trim();
  const open = String(formData.get("open") ?? "") === "1";

  if (!isGuestBookingMonthKey(monthKey)) {
    return { error: "Choose a month on the calendar." };
  }

  const year = Number(monthKey.slice(0, 4));
  const month = Number(monthKey.slice(5, 7));
  const todayIso = getPropertyTodayIso();
  if (!guestCalendarMonthIsSelectable({ year, month }, todayIso)) {
    return { error: "That month is outside the guest booking window." };
  }

  const current = await getGuestClosedBookingMonths();
  const next = toggleGuestClosedBookingMonth(current, monthKey, open);
  const saved = await saveGuestClosedBookingMonths(next);

  if (!saved.ok) {
    return { error: saved.error };
  }

  revalidatePublicCache(PUBLIC_CACHE_TAGS.propertySettings);
  revalidatePath("/");
  revalidatePath("/staff/availability");
  return {
    success: open
      ? "Saved — guests can pick that month."
      : "Saved — guests cannot pick that month.",
  };
}
