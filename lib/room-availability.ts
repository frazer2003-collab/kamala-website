import type { Locale } from "@/lib/i18n";

export function isRoomBookable(availableCount: number) {
  return availableCount > 0;
}

export function getRoomAvailabilityLabel(availableCount: number, locale: Locale = "en") {
  if (availableCount <= 0) {
    return locale === "th" ? "เต็มแล้ว" : "Fully booked";
  }

  if (availableCount === 1) {
    return locale === "th" ? "ว่าง 1 ห้อง" : "1 room available";
  }

  return locale === "th"
    ? `ว่าง ${availableCount} ห้อง`
    : `${availableCount} rooms available`;
}

export function formatRoomTypeAvailabilityCount(availableCount: number, locale: Locale = "en") {
  return getRoomAvailabilityLabel(availableCount, locale);
}
