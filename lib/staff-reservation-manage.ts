import { monthsOverlappingDateRange } from "@/lib/calendar";
import {
  getBookingsWithConversationMessages,
} from "@/lib/booking-chat";
import {
  getConfirmedBookingsOverlappingRange,
  getStaffBookingById,
} from "@/lib/booking-requests";
import {
  getChannelBlocksOverlappingRange,
  getRoomBlockById,
  isChannelReservation,
} from "@/lib/room-blocks";
import { getStaffRoomPromotions } from "@/lib/room-promotions";
import {
  buildRateLookup,
  getRoomDayRatesForMonth,
} from "@/lib/room-day-rates";
import { getStaffRooms } from "@/lib/rooms";
import {
  attachRoomNumbers,
  getStaffRoomUnits,
  occupancyFromBooking,
  occupancyFromChannelBlock,
} from "@/lib/room-units";
import { isStaffCalendarManageableStay } from "@/lib/staff-calendar-stay";
import type { ReservationRowKind } from "@/lib/staff-reservations";
import { getPropertySettings } from "@/lib/property-settings";
import type {
  StaffReservationManageDetail,
  StaffReservationManageShared,
} from "@/lib/staff-reservation-manage-types";

export type {
  StaffReservationManageDetail,
  StaffReservationManageShared,
} from "@/lib/staff-reservation-manage-types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Keep post-save redirects on Reservations. Reject open redirects. */
export function parseStaffReservationsReturnTo(value: string | null | undefined) {
  const raw = String(value ?? "").trim();
  if (!raw.startsWith("/staff/reservations")) {
    return null;
  }
  if (raw.startsWith("//") || raw.includes("://") || raw.includes("\\")) {
    return null;
  }

  try {
    const url = new URL(raw, "https://kamala.local");
    if (url.pathname !== "/staff/reservations") {
      return null;
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

export function staffReservationsReturnFromFormData(formData: FormData) {
  return parseStaffReservationsReturnTo(String(formData.get("return-to") ?? ""));
}

export function reservationsManageHrefFromReturnTo(
  returnTo: string,
  options: {
    open?: string;
    extras?: Record<string, string | undefined | null>;
  } = {},
) {
  const url = new URL(returnTo, "https://kamala.local");
  if (options.open) {
    url.searchParams.set("open", options.open);
  } else {
    url.searchParams.delete("open");
  }
  url.searchParams.delete("saved");
  url.searchParams.delete("error");
  url.searchParams.delete("detail");
  url.searchParams.delete("overlap");
  if (options.extras) {
    for (const [key, value] of Object.entries(options.extras)) {
      if (value) {
        url.searchParams.set(key, value);
      } else {
        url.searchParams.delete(key);
      }
    }
  }
  return `${url.pathname}${url.search}`;
}

function lastStayNightIso(departureDate: string) {
  if (!ISO_DATE.test(departureDate)) {
    return departureDate;
  }
  const [year, month, day] = departureDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day - 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

async function loadStayWindowContext(
  arrivalDate: string,
  departureDate: string,
  canWrite: boolean,
): Promise<StaffReservationManageShared> {
  const fromIso = arrivalDate;
  const toIso = lastStayNightIso(departureDate);
  const months = monthsOverlappingDateRange(fromIso, toIso);

  const [
    rooms,
    roomUnitsResult,
    overlappingBookings,
    overlappingChannels,
    promotions,
    settings,
    rateParts,
  ] = await Promise.all([
    getStaffRooms(),
    getStaffRoomUnits(),
    getConfirmedBookingsOverlappingRange(fromIso, toIso),
    getChannelBlocksOverlappingRange(fromIso, toIso),
    getStaffRoomPromotions(),
    getPropertySettings(),
    Promise.all(months.map((month) => getRoomDayRatesForMonth(month))),
  ]);

  const roomUnits = roomUnitsResult.units;
  const bookings = attachRoomNumbers(overlappingBookings.bookings, roomUnits);
  const blocks = attachRoomNumbers(overlappingChannels.blocks, roomUnits);
  const rateLookup = buildRateLookup(rateParts.flatMap((part) => part.entries));

  return {
    rooms,
    roomUnits,
    occupancies: [
      ...bookings.map(occupancyFromBooking),
      ...blocks.map(occupancyFromChannelBlock),
    ],
    promotions,
    rateOverrides: Object.fromEntries(rateLookup),
    currency: settings.currency,
    monthKey: arrivalDate.slice(0, 7),
    fromIso: arrivalDate,
    toIso: departureDate,
    canWrite,
  };
}

export async function loadStaffReservationManageDetail(options: {
  kind: ReservationRowKind;
  id: string;
  canWrite: boolean;
}): Promise<StaffReservationManageDetail> {
  const id = options.id.trim();
  if (!id) {
    return { kind: "missing", error: "That reservation could not be found." };
  }

  if (options.kind === "channel") {
    const block = await getRoomBlockById(id);
    if (!block || !isChannelReservation(block)) {
      return { kind: "missing", error: "That reservation could not be found." };
    }
    const shared = await loadStayWindowContext(
      block.startDate,
      block.endDate,
      options.canWrite,
    );
    const [numbered] = attachRoomNumbers([block], shared.roomUnits);
    return {
      ...shared,
      kind: "channel",
      block: numbered,
      canManage: options.canWrite && Boolean(numbered.databaseId),
      hasMessages: false,
    };
  }

  const booking = await getStaffBookingById(id);
  if (!booking) {
    return { kind: "missing", error: "That reservation could not be found." };
  }

  const shared = await loadStayWindowContext(
    booking.arrivalDate,
    booking.departureDate,
    options.canWrite,
  );
  const [numbered] = attachRoomNumbers([booking], shared.roomUnits);
  const messageIds = numbered.databaseId
    ? await getBookingsWithConversationMessages([numbered.databaseId])
    : new Set<string>();
  const canManageStay =
    options.canWrite &&
    Boolean(numbered.databaseId) &&
    isStaffCalendarManageableStay(numbered);

  return {
    ...shared,
    kind: "website",
    booking: numbered,
    canManage: canManageStay,
    canCancelStay: canManageStay,
    hasMessages: Boolean(
      numbered.databaseId && messageIds.has(numbered.databaseId),
    ),
  };
}
