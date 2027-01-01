"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { createStaffSupabaseClient, type BookingRequestRow } from "@/lib/supabase";
import {
  sendGuestBookingEmail,
  sendStaffBankPaymentToConfirmEmail,
  sendStaffBookingEmail,
  sendStaffStayChangeEmail,
} from "@/lib/email";
import { getSiteUrl } from "@/lib/site-url";
import {
  ensureConversationToken,
  getGuestChatUrl,
  guestHasConversationLink,
  recordStaffChatMessage,
  seedGuestNoteMessage,
} from "@/lib/booking-chat";
import { isOtaBookingSource, parseBookingSource, isChannelBlockRow } from "@/lib/booking-source";
import { parsePaymentCollectedVia } from "@/lib/payment-collected";
import {
  formatMoneySuffix,
  getStripeCurrencyCode,
  parseMoneyAmount,
} from "@/lib/currency";
import { getPropertySettings } from "@/lib/property-settings";
import { getGuestOpenBookingMonths } from "@/lib/guest-booking-months-store";
import { stayUsesOnlyOpenGuestBookingMonths } from "@/lib/guest-booking-months";
import { requireStaffCalendarWrite, requireStaffSession } from "@/lib/staff-auth";
import { checkStayCapacity, hasCapacityForStay } from "@/lib/booking-capacity";
import {
  countUnassignedDoorHolds,
  guestSellableDoorCount,
} from "@/lib/calendar-timeline";
import {
  fulfillBookingDeposit,
  releaseBookingReservation,
} from "@/lib/booking-payments";
import { getBankClaimCardError } from "@/lib/booking-payment-race";
import { resolveConfirmPaidAt } from "@/lib/booking-confirm";
import { bookingReservesRoom } from "@/lib/booking-reservation";
import { isStaffCalendarManageableStay } from "@/lib/staff-calendar-stay";
import {
  guestBankRefundSentence,
  guestCardRefundSentence,
} from "@/lib/refund-notice";
import { isStripeChargeAlreadyRefunded } from "@/lib/stripe-refund";
import { PUBLIC_CACHE_TAGS, revalidatePublicCache } from "@/lib/public-cache";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getRoomForBooking, getStaffRooms } from "@/lib/rooms";
import { resolveRoomTypeChange } from "@/lib/room-type-change";
import {
  buildStaffCalendarHref,
  getPropertyTodayIso,
  isPastCalendarDate,
  staffCalendarRangeFromFormData,
  type StaffCalendarHrefOptions,
} from "@/lib/calendar";
import {
  reservationsManageHrefFromReturnTo,
  staffReservationsReturnFromFormData,
} from "@/lib/staff-reservation-manage";
import { guestNightAvailabilityLatestIso } from "@/lib/guest-night-availability-shared";
import { addIsoDays, eachIsoDayInclusive } from "@/lib/room-day-inventory";
import {
  releaseDiscountCodeUse,
} from "@/lib/discount-codes-store";
import {
  getBookingQuote as loadBookingQuote,
  quoteRoomStay,
} from "@/lib/booking-quote";
import { guestRateLimitOrNull } from "@/lib/enforce-request-rate-limit";
import { isRoomBookable } from "@/lib/room-availability";
import { resolveStayStatusFromDates } from "@/lib/stay-status";
import { parseStayEndReason } from "@/lib/stay-end-reason";
import {
  getConfirmedBookings,
  getConfirmedBookingsOverlappingRange,
  getStaffBookingById,
} from "@/lib/booking-requests";
import {
  calculateStripeChargeAmount,
  cardRefundKeepingCharge,
  resolveBookingStayTotal,
  STRIPE_BANK_CHARGE_RATE,
} from "@/lib/payment-pricing";
import { isBankTransferAvailable } from "@/lib/bank-transfer";
import {
  resolveCalendarDoorDrop,
  roomIdForDoorAssign,
} from "@/lib/calendar-door-drop";
import {
  findUnitAssignmentConflict,
  getAssignableUnitsForStay,
  getRoomUnitById,
  getStaffRoomUnits,
  getTypeUnitIdSet,
  isUnitEligibleForRoom,
  occupancyFromBooking,
  occupancyFromChannelBlock,
} from "@/lib/room-units";
import {
  getChannelBlocksOverlappingRange,
  getChannelReservations,
  getRoomBlockById,
  isChannelReservation,
} from "@/lib/room-blocks";
import {
  createDepositPaymentIntent,
  getStripe,
  getStripeMinimumChargeAmount,
  hasStripeConfig,
  hasStripeServerConfig,
} from "@/lib/stripe";
import {
  resolveBedSetupForRoom,
  resolveStaffBedSetup,
} from "@/lib/bed-setup";
import { MAX_STAY_NIGHTS, MIN_STAY_NIGHTS, countStayNights, isStayLengthAllowed } from "@/lib/stay-dates";
import { cleanFoundViaDetail, parseFoundVia } from "@/lib/found-via";

function calendarHrefFromFormData(
  formData: FormData,
  options: Omit<StaffCalendarHrefOptions, "month" | "from" | "to"> & {
    month?: string;
  } = {},
) {
  const reservationsReturn = staffReservationsReturnFromFormData(formData);
  if (reservationsReturn) {
    return reservationsManageHrefFromReturnTo(reservationsReturn, {
      open: options.booking || options.block,
      extras: options.extras,
    });
  }

  const range = staffCalendarRangeFromFormData(formData);
  return buildStaffCalendarHref({
    ...options,
    month: range.month || options.month,
    from: range.from,
    to: range.to,
  });
}

export async function getBookingQuote(
  roomId: string,
  arrival: string,
  departure: string,
  discountCodeInput?: string,
) {
  const limited = await guestRateLimitOrNull("quote");
  if (limited) {
    return {
      nights: 0,
      total: 0,
      baseTotal: 0,
      promoNights: 0,
      hasPromotion: false,
      baseNightlyRate: 0,
      effectiveNightlyRate: null,
      promoPercentOff: null,
      promoNote: null,
      discountCodeApplied: false,
      discountCodeError: null,
      discountCodeId: null,
      discountCodeText: null,
      rateLimitMessage: limited,
    };
  }
  return loadBookingQuote(roomId, arrival, departure, discountCodeInput);
}

export type BookingFormValues = {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomId: string;
  arrival: string;
  departure: string;
  note: string;
  bedSetup: string;
  foundVia?: string;
  foundViaDetail?: string;
};

export type BookingActionState = {
  status: "idle" | "payment_ready" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
  values?: BookingFormValues;
  payment?: {
    clientSecret: string | null;
    bookingId: string;
    conversationToken: string;
    stayTotal: number;
    cardTotalDue: number;
  };
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 && value.length <= 30;
}

function appendCalendarError(href: string, code: string, detail?: string) {
  const [path, query = ""] = href.split("?");
  const params = new URLSearchParams(query);
  params.set("error", code);
  if (detail?.trim()) {
    params.set("detail", detail.trim().slice(0, 280));
  } else {
    params.delete("detail");
  }
  return `${path}?${params.toString()}`;
}

function classifyRoomUnitSaveError(message: string): {
  code: "room-unit-setup" | "room-unit-cache" | "invalid-room-number" | "save-failed";
  detail: string;
} {
  const detail = message.trim() || "Unknown database error.";

  if (/schema cache/i.test(message) || /Could not find the ['"]room_unit_id['"] column/i.test(message)) {
    return {
      code: "room-unit-cache",
      detail:
        "Supabase API cache is stale. In the SQL editor run: NOTIFY pgrst, 'reload schema'; — or Dashboard → Settings → API → Reload schema.",
    };
  }

  if (/column ['"]?room_unit_id['"]? .* does not exist|room_blocks\.room_unit_id/i.test(message)) {
    return {
      code: "room-unit-setup",
      detail: "Column room_blocks.room_unit_id is missing. Run supabase/schema.sql, then NOTIFY pgrst, 'reload schema';",
    };
  }

  if (/foreign key|not present in table ['"]?room_units['"]?/i.test(message)) {
    return {
      code: "invalid-room-number",
      detail: "That door number is not in room_units. Re-run supabase/schema.sql to seed numbers.",
    };
  }

  return { code: "save-failed", detail };
}

function getValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function parseDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getBookingFormValues(formData: FormData): BookingFormValues {
  return {
    guestName: getValue(formData, "guest-name"),
    guestEmail: getValue(formData, "guest-email").toLowerCase(),
    guestPhone: getValue(formData, "guest-phone"),
    roomId: getValue(formData, "room"),
    arrival: getValue(formData, "arrival"),
    departure: getValue(formData, "departure"),
    note: getValue(formData, "guest-note"),
    bedSetup: getValue(formData, "bed-setup"),
    foundVia: getValue(formData, "found-via"),
    foundViaDetail: getValue(formData, "found-via-detail"),
  };
}

/** Optional marketing answer. Never blocks or fails a booking. */
async function saveFoundVia(bookingId: string, formData: FormData) {
  const foundVia = parseFoundVia(getValue(formData, "found-via"));
  if (!foundVia) {
    return;
  }
  const { error } = await createStaffSupabaseClient()
    .from("booking_requests")
    .update({
      found_via: foundVia,
      found_via_detail: cleanFoundViaDetail(foundVia, getValue(formData, "found-via-detail")),
    })
    .eq("id", bookingId);
  if (error) {
    console.error("Could not save found_via:", error.message);
  }
}

function bookingErrorState(
  message: string,
  formData: FormData,
  fieldErrors?: Record<string, string>,
): BookingActionState {
  return {
    status: "error",
    message,
    fieldErrors,
    values: getBookingFormValues(formData),
  };
}

function getBookingInsertErrorMessage(error: { message?: string; code?: string }) {
  const message = error.message ?? "";

  if (
    message.includes("deposit_amount") ||
    message.includes("pending_payment") ||
    message.includes("booking_requests_status_check") ||
    message.includes("guest_phone") ||
    error.code === "42501" ||
    message.toLowerCase().includes("row-level security")
  ) {
    return "We couldn’t save this booking just now. Please try again in a moment, or message us if it keeps happening.";
  }

  return "We could not save the request. Check the booking details or try again in a moment.";
}

function isMissingAtomicBookingRpc(error: { message?: string; code?: string } | null) {
  const message = (error?.message ?? "").toLowerCase();
  return (
    message.includes("create_guest_booking_if_capacity") ||
    message.includes("could not find the function") ||
    message.includes("schema cache") ||
    error?.code === "PGRST202"
  );
}

export async function createBookingRequest(
  _previousState: BookingActionState,
  formData: FormData,
): Promise<BookingActionState> {
  const limited = await guestRateLimitOrNull("booking");
  if (limited) {
    return bookingErrorState(limited, formData);
  }

  const guestName = getValue(formData, "guest-name");
  const guestEmail = getValue(formData, "guest-email").toLowerCase();
  const guestPhone = getValue(formData, "guest-phone");
  const roomId = getValue(formData, "room");
  const arrival = getValue(formData, "arrival");
  const departure = getValue(formData, "departure");
  const note = getValue(formData, "guest-note");
  const propertySettings = await getPropertySettings();
  const bankTransferConfigured = isBankTransferAvailable(
    propertySettings,
    propertySettings.currency,
  );
  const selectedRoom = await getRoomForBooking(roomId);
  const arrivalDate = parseDate(arrival);
  const departureDate = parseDate(departure);
  const fieldErrors: Record<string, string> = {};
  const bedResolution = selectedRoom
    ? resolveBedSetupForRoom(selectedRoom.id, getValue(formData, "bed-setup"))
    : { bedSetup: null, error: null };
  const bedSetup = bedResolution.bedSetup;

  if (guestName.length < 2) {
    fieldErrors["guest-name"] = "Please enter the guest name.";
  }

  if (!guestEmail) {
    fieldErrors["guest-email"] = "Enter an email address staff can reply to.";
  } else if (!emailPattern.test(guestEmail)) {
    fieldErrors["guest-email"] = "Enter a valid email address.";
  }

  if (!guestPhone) {
    fieldErrors["guest-phone"] = "Enter a phone number we can reach you on.";
  } else if (!isValidPhone(guestPhone)) {
    fieldErrors["guest-phone"] = "Enter a valid phone number with at least 7 digits.";
  }

  if (!selectedRoom) {
    fieldErrors.room = "Choose one of the listed rooms.";
  }

  if (!arrivalDate) {
    fieldErrors.arrival = "Choose an arrival date.";
  }

  if (!departureDate) {
    fieldErrors.departure = "Choose a departure date.";
  }

  if (arrivalDate && departureDate && departureDate <= arrivalDate) {
    fieldErrors.departure = "Departure must be after arrival.";
  }

  if (arrivalDate) {
    const today = getPropertyTodayIso();
    if (arrival < today) {
      fieldErrors.arrival = "Choose a date that has not passed.";
    } else if (arrival > guestNightAvailabilityLatestIso(today)) {
      fieldErrors.arrival = `Choose dates through 31 December ${guestNightAvailabilityLatestIso(today).slice(0, 4)}.`;
    }
  }

  if (arrivalDate && departureDate && departureDate > arrivalDate) {
    const openMonths = await getGuestOpenBookingMonths();
    if (!stayUsesOnlyOpenGuestBookingMonths(arrival, departure, openMonths)) {
      fieldErrors.arrival = "Those months are not open for booking. Choose other dates.";
    }
  }

  if (selectedRoom && !isRoomBookable(selectedRoom.availableCount)) {
    fieldErrors.room = "This room is full. Choose another room or ask about flexible dates in your note.";
  }

  if (bedResolution.error) {
    fieldErrors["bed-setup"] = bedResolution.error;
  }

  if (Object.keys(fieldErrors).length > 0 || !selectedRoom || !arrivalDate || !departureDate) {
    return bookingErrorState(
      "Please fix the highlighted details before sending the request.",
      formData,
      fieldErrors,
    );
  }

  const nights = countStayNights(arrival, departure);

  if (nights === null || !isStayLengthAllowed(nights)) {
    return bookingErrorState(
      `Stays can be requested for ${MIN_STAY_NIGHTS} to ${MAX_STAY_NIGHTS} nights.`,
      formData,
      {
        departure: `Choose a stay between ${MIN_STAY_NIGHTS} and ${MAX_STAY_NIGHTS} nights.`,
      },
    );
  }

  if (!bankTransferConfigured && !hasStripeConfig()) {
    return bookingErrorState(
      "Online payment is temporarily unavailable. Please contact the guesthouse to complete your booking.",
      formData,
    );
  }

  const quote = await quoteRoomStay(
    selectedRoom.id,
    selectedRoom.rate,
    arrival,
    departure,
    getValue(formData, "discount-code"),
  );

  if (quote.discountCodeError) {
    return bookingErrorState(quote.discountCodeError, formData, {
      "discount-code": quote.discountCodeError,
    });
  }

  const estimatedTotal = quote.total;
  const stripeCharge = calculateStripeChargeAmount(estimatedTotal);
  const depositAmount = estimatedTotal;
  const minimumCharge = getStripeMinimumChargeAmount(propertySettings.currency);

  if (!bankTransferConfigured && stripeCharge.totalDue < minimumCharge) {
    return bookingErrorState(
      `This stay totals ${formatMoneySuffix(stripeCharge.totalDue, propertySettings.currency)}. Online card payment isn’t available for this amount — please contact the guesthouse, or try different dates.`,
      formData,
    );
  }

  const capacity = await checkStayCapacity(
    selectedRoom.id,
    arrival,
    departure,
    selectedRoom.availableCount,
  );

  if (!capacity.ok) {
    if (capacity.reason === "verify-failed") {
      return bookingErrorState(
        "We couldn’t confirm availability just now. Please try again in a moment, or message us if it keeps happening.",
        formData,
        {
          room: "We couldn’t confirm availability for these dates. Please try again.",
        },
      );
    }

    return bookingErrorState(
      "This room is full for those dates. Choose another room or different dates.",
      formData,
      { room: "This room is full for those dates. Choose another room or different dates." },
    );
  }

  const [{ units }, confirmed, channels] = await Promise.all([
    getStaffRoomUnits(),
    getConfirmedBookings(),
    getChannelReservations(),
  ]);
  const occupancies = [
    ...confirmed.bookings.map(occupancyFromBooking),
    ...channels.blocks.map(occupancyFromChannelBlock),
  ];
  const freeDoors = getAssignableUnitsForStay({
    units,
    roomId: selectedRoom.id,
    arrivalDate: arrival,
    departureDate: departure,
    occupancies,
  }).length;
  const parkedHolds = countUnassignedDoorHolds({
    roomId: selectedRoom.id,
    arrival,
    departure,
    bookings: confirmed.bookings,
    channelBlocks: channels.blocks,
    typeUnitIds: getTypeUnitIdSet(units, selectedRoom.id),
  });
  if (guestSellableDoorCount(freeDoors, parkedHolds) <= 0) {
    return bookingErrorState(
      "This room is full for those dates. Choose another room or different dates.",
      formData,
      { room: "This room is full for those dates. Choose another room or different dates." },
    );
  }

  try {
    const supabase = createStaffSupabaseClient();
    const conversationToken = randomUUID();
    let booking: BookingRequestRow | null = null;

    const { data: atomicData, error: atomicError } = await supabase.rpc(
      "create_guest_booking_if_capacity",
      {
        p_guest_name: guestName,
        p_guest_email: guestEmail,
        p_guest_phone: guestPhone,
        p_room_id: selectedRoom.id,
        p_room_name: selectedRoom.name,
        p_arrival_date: arrival,
        p_departure_date: departure,
        p_nights: nights,
        p_estimated_total: estimatedTotal,
        p_deposit_amount: depositAmount,
        p_note: note || null,
        p_conversation_token: conversationToken,
        p_available_count: selectedRoom.availableCount,
        p_bed_setup: bedSetup,
        p_discount_code_id: quote.discountCodeId,
        p_discount_code_text: quote.discountCodeText,
      },
    );

    if (!atomicError && atomicData && typeof atomicData === "object") {
      const payload = atomicData as {
        ok?: boolean;
        reason?: string;
        booking?: BookingRequestRow;
      };

      if (payload.ok === false) {
        if (payload.reason === "verify-failed") {
          return bookingErrorState(
            "We couldn’t confirm availability just now. Please try again in a moment, or message us if it keeps happening.",
            formData,
            {
              room: "We couldn’t confirm availability for these dates. Please try again.",
            },
          );
        }

        if (payload.reason === "code_unavailable") {
          return bookingErrorState(
            "This promo code can't be used for this stay. Try again or continue without it.",
            formData,
            {
              "discount-code": "This promo code can't be used for this stay.",
            },
          );
        }

        return bookingErrorState(
          "This room is full for those dates. Choose another room or different dates.",
          formData,
          { room: "This room is full for those dates. Choose another room or different dates." },
        );
      }

      if (payload.ok && payload.booking?.id) {
        booking = payload.booking;
      }
    } else if (atomicError && isMissingAtomicBookingRpc(atomicError)) {
      console.error("create_guest_booking_if_capacity missing:", atomicError);
      return bookingErrorState(
        "Online booking is temporarily unavailable. Please contact the guesthouse to complete your booking, or try again later.",
        formData,
      );
    } else if (atomicError) {
      console.error("create_guest_booking_if_capacity failed:", atomicError);
      return bookingErrorState(getBookingInsertErrorMessage(atomicError), formData);
    }

    if (!booking) {
      return bookingErrorState(
        "We couldn’t save this booking just now. Please try again in a moment, or message us if it keeps happening.",
        formData,
      );
    }

    await Promise.all([seedGuestNoteMessage(booking), saveFoundVia(booking.id, formData)]);

    after(() =>
      import("@/lib/staff-desk-notifications")
        .then(({ recordStaffDeskNotification }) =>
          recordStaffDeskNotification({
            kind: "booking_created",
            title: `${booking.guest_name} · new booking`,
            body: `${booking.room_name} · ${booking.arrival_date} → ${booking.departure_date}`,
            bookingId: booking.id,
            stayArrival: booking.arrival_date,
            stayDeparture: booking.departure_date,
            href: `/staff/transfers?booking=${encodeURIComponent(booking.id)}&view=inbox`,
          }),
        )
        .catch(() => null),
    );

    const stayTotal = resolveBookingStayTotal({
      depositAmount: booking.deposit_amount,
      estimatedTotal: booking.estimated_total,
    });
    const persistedStripeCharge = calculateStripeChargeAmount(stayTotal);
    const checkoutToken = booking.conversation_token || conversationToken;

    if (!checkoutToken) {
      return bookingErrorState(
        "We couldn’t start checkout just now. Please try again in a moment.",
        formData,
      );
    }

    if (bankTransferConfigured) {
      // Notify as soon as bank/QR checkout is offered — guests often transfer
      // and forget I've paid, which otherwise leaves the request silent.
      const bankAmount = booking.deposit_amount ?? booking.estimated_total ?? stayTotal;
      after(() =>
        sendStaffBankPaymentToConfirmEmail({
          guestName: booking.guest_name,
          guestEmail: booking.guest_email,
          guestPhone: booking.guest_phone ?? "",
          roomName: booking.room_name,
          arrivalDate: booking.arrival_date,
          departureDate: booking.departure_date,
          nights: booking.nights,
          amountLabel: formatMoneySuffix(bankAmount, propertySettings.currency),
          staffUrl: `${getSiteUrl()}/staff/transfers?booking=${encodeURIComponent(booking.id)}&view=inbox`,
        }).catch(() => null),
      );

      return {
        status: "payment_ready",
        message: "",
        values: getBookingFormValues(formData),
        payment: {
          clientSecret: null,
          bookingId: booking.id,
          conversationToken: checkoutToken,
          stayTotal,
          cardTotalDue: persistedStripeCharge.totalDue,
        },
      };
    }

    const paymentIntent = await createDepositPaymentIntent({
      bookingId: booking.id,
      guestEmail,
      roomName: selectedRoom.name,
      arrival,
      departure,
      depositAmount: persistedStripeCharge.totalDue,
      stayTotal: persistedStripeCharge.stayTotal,
      surcharge: persistedStripeCharge.surcharge,
      currency: propertySettings.currency,
      propertyName: propertySettings.propertyName,
      hasPromotion: quote.hasPromotion,
    });

    if (!paymentIntent.client_secret) {
      await supabase
        .from("booking_requests")
        .delete()
        .eq("id", booking.id)
        .eq("status", "pending_payment");

      return bookingErrorState(
        "We could not start card payment. Please try again in a moment.",
        formData,
      );
    }

    await supabase
      .from("booking_requests")
      .update({ stripe_payment_intent_id: paymentIntent.id })
      .eq("id", booking.id);

    return {
      status: "payment_ready",
      message: "",
      values: getBookingFormValues(formData),
      payment: {
        clientSecret: paymentIntent.client_secret,
        bookingId: booking.id,
        conversationToken: checkoutToken,
        stayTotal,
        cardTotalDue: persistedStripeCharge.totalDue,
      },
    };
  } catch {
    return bookingErrorState(
      "We couldn’t start checkout just now. Please try again in a moment.",
      formData,
    );
  }
}

function bookingMatchesCheckoutToken(
  booking: { id: string; conversation_token: string | null },
  bookingId: string,
  conversationToken: string,
) {
  return (
    Boolean(bookingId) &&
    Boolean(conversationToken) &&
    booking.id === bookingId &&
    booking.conversation_token === conversationToken
  );
}

export async function cancelPendingBooking(
  bookingId: string,
  conversationToken: string,
) {
  if (!bookingId || !conversationToken) {
    return;
  }

  const limited = await guestRateLimitOrNull("payment");
  if (limited) {
    return;
  }

  const supabase = createStaffSupabaseClient();
  const { data: booking } = await supabase
    .from("booking_requests")
    .select("id, stripe_payment_intent_id, status, conversation_token, discount_code_id")
    .eq("id", bookingId)
    .maybeSingle();

  if (
    !booking ||
    booking.status !== "pending_payment" ||
    !bookingMatchesCheckoutToken(booking, bookingId, conversationToken)
  ) {
    return;
  }

  if (booking.stripe_payment_intent_id && hasStripeServerConfig()) {
    try {
      await getStripe().paymentIntents.cancel(booking.stripe_payment_intent_id);
    } catch {
      // Intent may already be canceled or completed.
    }
  }

  if (booking.discount_code_id) {
    await releaseDiscountCodeUse(booking.discount_code_id);
  }

  await supabase
    .from("booking_requests")
    .delete()
    .eq("id", bookingId)
    .eq("status", "pending_payment")
    .eq("conversation_token", conversationToken);
}

export async function cancelBookingHoldBooking(formData: FormData) {
  await requireStaffCalendarWrite();

  const bookingId = getValue(formData, "booking-id");
  if (!bookingId) {
    redirect("/staff/transfers");
  }

  const supabase = createStaffSupabaseClient();
  const { data: booking } = await supabase
    .from("booking_requests")
    .select(
      "id, status, deposit_paid_at, bank_transfer_claimed_at, stripe_payment_intent_id, discount_code_id",
    )
    .eq("id", bookingId)
    .maybeSingle();

  const cancellable =
    booking &&
    !booking.deposit_paid_at &&
    ((booking.status === "pending_payment" && !booking.bank_transfer_claimed_at) ||
      (Boolean(booking.bank_transfer_claimed_at) &&
        (booking.status === "awaiting" ||
          booking.status === "needs-reply" ||
          booking.status === "new")));

  if (!cancellable) {
    redirect(
      `/staff/transfers?booking=${encodeURIComponent(bookingId)}&error=cancel-hold-failed`,
    );
  }

  if (booking.stripe_payment_intent_id) {
    await cancelPaymentIntentBestEffort(booking.stripe_payment_intent_id);
  }

  if (booking.discount_code_id) {
    await releaseDiscountCodeUse(booking.discount_code_id);
  }

  await supabase.from("booking_requests").delete().eq("id", bookingId);

  revalidatePath("/");
  revalidatePath("/staff");
  revalidatePath("/staff/calendar");
  redirect("/staff/transfers?hold-cancelled=1");
}

/** @deprecated Use cancelBookingHoldBooking */
export async function releaseCheckoutHoldBooking(formData: FormData) {
  return cancelBookingHoldBooking(formData);
}

async function cancelPaymentIntentBestEffort(paymentIntentId: string) {
  if (!hasStripeServerConfig()) {
    return;
  }

  try {
    await getStripe().paymentIntents.cancel(paymentIntentId);
  } catch {
    // Intent may already be canceled or completed.
  }
}

export async function startCardPaymentForBooking(
  bookingId: string,
  conversationToken: string,
): Promise<
  | { ok: true; clientSecret: string; stayTotal: number; cardTotalDue: number }
  | { ok: false; errorCode: "cardPaymentStartFailed" | "requestRateLimited" }
> {
  const limited = await guestRateLimitOrNull("payment");
  if (limited) {
    return { ok: false, errorCode: "requestRateLimited" };
  }

  if (!bookingId || !conversationToken) {
    return { ok: false, errorCode: "cardPaymentStartFailed" };
  }

  if (!hasStripeConfig()) {
    return { ok: false, errorCode: "cardPaymentStartFailed" };
  }

  const supabase = createStaffSupabaseClient();
  const { data: booking } = await supabase
    .from("booking_requests")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (
    !booking ||
    booking.status !== "pending_payment" ||
    !bookingMatchesCheckoutToken(booking, bookingId, conversationToken)
  ) {
    return { ok: false, errorCode: "cardPaymentStartFailed" };
  }

  const propertySettings = await getPropertySettings();
  const stripeCharge = calculateStripeChargeAmount(
    booking.deposit_amount ?? booking.estimated_total,
  );
  const minimumCharge = getStripeMinimumChargeAmount(propertySettings.currency);

  if (stripeCharge.totalDue < minimumCharge) {
    return { ok: false, errorCode: "cardPaymentStartFailed" };
  }

  try {
    const createdNewPaymentIntent = !booking.stripe_payment_intent_id;
    const paymentIntent = booking.stripe_payment_intent_id
      ? await getStripe().paymentIntents.update(booking.stripe_payment_intent_id, {
          amount: stripeCharge.totalDue * 100,
          receipt_email: booking.guest_email,
          payment_method_types: ["card"],
          metadata: {
            booking_id: booking.id,
            room_name: booking.room_name,
            stay_total: String(stripeCharge.stayTotal),
            bank_charge: String(stripeCharge.surcharge),
            bank_charge_rate: String(STRIPE_BANK_CHARGE_RATE),
            payment_methods: "card",
          },
        })
      : await createDepositPaymentIntent({
          bookingId: booking.id,
          guestEmail: booking.guest_email,
          roomName: booking.room_name,
          arrival: booking.arrival_date,
          departure: booking.departure_date,
          depositAmount: stripeCharge.totalDue,
          stayTotal: stripeCharge.stayTotal,
          surcharge: stripeCharge.surcharge,
          currency: propertySettings.currency,
          propertyName: propertySettings.propertyName,
          hasPromotion: false,
        });

    if (!paymentIntent.client_secret) {
      if (createdNewPaymentIntent) {
        await cancelPaymentIntentBestEffort(paymentIntent.id);
      }
      return { ok: false, errorCode: "cardPaymentStartFailed" };
    }

    const attachQuery = supabase
      .from("booking_requests")
      .update({ stripe_payment_intent_id: paymentIntent.id })
      .eq("id", booking.id)
      .eq("status", "pending_payment");

    const { data: updatedBooking, error } = await (createdNewPaymentIntent
      ? attachQuery.is("stripe_payment_intent_id", null)
      : attachQuery
    )
      .select("id")
      .maybeSingle();

    if (error || !updatedBooking) {
      if (createdNewPaymentIntent) {
        await cancelPaymentIntentBestEffort(paymentIntent.id);
      }
      return { ok: false, errorCode: "cardPaymentStartFailed" };
    }

    return {
      ok: true,
      clientSecret: paymentIntent.client_secret,
      stayTotal: stripeCharge.stayTotal,
      cardTotalDue: stripeCharge.totalDue,
    };
  } catch {
    return { ok: false, errorCode: "cardPaymentStartFailed" };
  }
}

export async function claimBankTransferPayment(
  bookingId: string,
  conversationToken: string,
): Promise<
  | { ok: true }
  | {
      ok: false;
      errorCode:
        | "bankTransferClaimFailed"
        | "card_already_paid"
        | "card_processing"
        | "requestRateLimited";
    }
> {
  const limited = await guestRateLimitOrNull("payment");
  if (limited) {
    return { ok: false, errorCode: "requestRateLimited" };
  }

  if (!bookingId || !conversationToken) {
    return { ok: false, errorCode: "bankTransferClaimFailed" };
  }

  const propertySettings = await getPropertySettings();
  if (!isBankTransferAvailable(propertySettings, propertySettings.currency)) {
    return { ok: false, errorCode: "bankTransferClaimFailed" };
  }

  const supabase = createStaffSupabaseClient();
  const { data: booking } = await supabase
    .from("booking_requests")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (
    !booking ||
    booking.status !== "pending_payment" ||
    !bookingMatchesCheckoutToken(booking, bookingId, conversationToken)
  ) {
    return { ok: false, errorCode: "bankTransferClaimFailed" };
  }

  const room = await getRoomForBooking(booking.room_id);
  if (!room) {
    return { ok: false, errorCode: "bankTransferClaimFailed" };
  }

  const hasCapacity = await hasCapacityForStay(
    booking.room_id,
    booking.arrival_date,
    booking.departure_date,
    room.availableCount,
    { excludeBookingId: booking.id },
  );
  if (!hasCapacity) {
    return { ok: false, errorCode: "bankTransferClaimFailed" };
  }

  if (booking.stripe_payment_intent_id) {
    if (!hasStripeServerConfig()) {
      return { ok: false, errorCode: "bankTransferClaimFailed" };
    }

    try {
      const paymentIntent = await getStripe().paymentIntents.retrieve(
        booking.stripe_payment_intent_id,
      );
      const cardError = getBankClaimCardError(paymentIntent.status);
      if (cardError) {
        return {
          ok: false,
          errorCode: cardError,
        };
      }
    } catch {
      return { ok: false, errorCode: "bankTransferClaimFailed" };
    }
  }

  const claimedAt = new Date().toISOString();
  const stripePaymentIntentId = booking.stripe_payment_intent_id;
  const claimQuery = supabase
    .from("booking_requests")
    .update({
      status: "awaiting",
      bank_transfer_claimed_at: claimedAt,
      stripe_payment_intent_id: null,
    })
    .eq("id", booking.id)
    .eq("status", "pending_payment");
  const { data: claimedBooking, error } = await (stripePaymentIntentId
    ? claimQuery.eq("stripe_payment_intent_id", stripePaymentIntentId)
    : claimQuery.is("stripe_payment_intent_id", null))
    .select("id")
    .maybeSingle();

  if (error || !claimedBooking) {
    return { ok: false, errorCode: "bankTransferClaimFailed" };
  }

  if (stripePaymentIntentId) {
    try {
      await getStripe().paymentIntents.cancel(stripePaymentIntentId);
    } catch {
      let cardError: ReturnType<typeof getBankClaimCardError> = null;
      let shouldRestoreCardPath = true;

      try {
        const paymentIntent =
          await getStripe().paymentIntents.retrieve(stripePaymentIntentId);
        cardError = getBankClaimCardError(paymentIntent.status);
        shouldRestoreCardPath = paymentIntent.status !== "canceled";
      } catch {
        // Unknown Stripe state is unsafe for a bank claim; preserve the card path.
      }

      if (shouldRestoreCardPath) {
        const { data: restoredBooking } = await supabase
          .from("booking_requests")
          .update({
            status: "pending_payment",
            bank_transfer_claimed_at: null,
            stripe_payment_intent_id: stripePaymentIntentId,
          })
          .eq("id", booking.id)
          .eq("status", "awaiting")
          .eq("bank_transfer_claimed_at", claimedAt)
          .is("deposit_paid_at", null)
          .is("stripe_payment_intent_id", null)
          .select("id")
          .maybeSingle();

        if (!restoredBooking) {
          return { ok: false, errorCode: "bankTransferClaimFailed" };
        }

        if (cardError === "card_already_paid") {
          await fulfillBookingDeposit({
            bookingId: booking.id,
            paymentIntentId: stripePaymentIntentId,
          });
        }

        return {
          ok: false,
          errorCode: cardError ?? "bankTransferClaimFailed",
        };
      }
    }
  }

  revalidatePath("/staff");
  revalidatePath("/staff/calendar");
  return { ok: true };
}

export async function setPendingBookingPaymentMethods(
  bookingId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const limited = await guestRateLimitOrNull("payment");
  if (limited) {
    return { ok: false, message: limited };
  }

  if (!bookingId) {
    return { ok: false, message: "Payment method update failed. Try again." };
  }

  if (!hasStripeServerConfig()) {
    return { ok: false, message: "Payments are not configured yet." };
  }

  const supabase = createStaffSupabaseClient();
  const { data: booking } = await supabase
    .from("booking_requests")
    .select("stripe_payment_intent_id, status")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking || booking.status !== "pending_payment" || !booking.stripe_payment_intent_id) {
    return { ok: false, message: "This payment session expired. Edit details and try again." };
  }

  try {
    await getStripe().paymentIntents.update(booking.stripe_payment_intent_id, {
      payment_method_types: ["card"],
    });
    return { ok: true };
  } catch {
    return {
      ok: false,
      message: "Could not switch payment method. Try again in a moment.",
    };
  }
}

async function getBookingForStaff(bookingId: string) {
  const supabase = createStaffSupabaseClient();
  const { data, error } = await supabase
    .from("booking_requests")
    .select("*")
    .eq("id", bookingId)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

export async function confirmBookingRequest(formData: FormData) {
  await requireStaffCalendarWrite();

  const bookingId = getValue(formData, "booking-id");
  const message =
    getValue(formData, "staff-message") ||
    "Good news — your room is confirmed. We will follow up shortly with arrival details.";

  const booking = await getBookingForStaff(bookingId);
  if (!booking) {
    return;
  }

  const supabase = createStaffSupabaseClient();
  const confirmedAt = resolveConfirmPaidAt({
    status: booking.status,
    depositPaidAt: booking.deposit_paid_at,
    bankTransferClaimedAt: booking.bank_transfer_claimed_at,
    now: new Date().toISOString(),
  });
  await supabase
    .from("booking_requests")
    .update({
      status: "confirmed",
      ...(confirmedAt ? { deposit_paid_at: confirmedAt } : {}),
    })
    .eq("id", bookingId);

  const notifyResult = await recordStaffChatMessage({
    booking: { ...booking, status: "confirmed" },
    body: message,
    emailKind: "confirmation",
  });

  const calendarHref = `/staff/calendar?month=${booking.arrival_date.slice(0, 7)}&booking=${encodeURIComponent(bookingId)}`;

  revalidatePath("/");
  revalidatePath("/staff");
  revalidatePath("/staff/calendar");

  if (
    notifyResult.ok &&
    guestHasConversationLink(booking.guest_email) &&
    notifyResult.emailSent === false
  ) {
    redirect(`${calendarHref}&confirm-email=failed`);
  }

  redirect(calendarHref);
}

export type UpdateConfirmedBookingState = {
  status: "idle" | "error" | "redirect";
  error?: string;
  /** Client navigates here after a successful save (closes the stay panel). */
  redirectTo?: string;
};

export async function updateConfirmedBooking(
  bookingId: string,
  _previousState: UpdateConfirmedBookingState,
  formData: FormData,
): Promise<UpdateConfirmedBookingState> {
  await requireStaffCalendarWrite();

  const month = getValue(formData, "month");
  const arrival = getValue(formData, "arrival");
  const departure = getValue(formData, "departure");
  const staffNote = getValue(formData, "staff-note");
  const guestName = getValue(formData, "guest-name");
  const guestPhone = getValue(formData, "guest-phone");
  const guestEmailInput = getValue(formData, "guest-email").toLowerCase();
  const guestEmail = guestEmailInput || walkInEmailFallback;
  const roomUnitIdRaw = getValue(formData, "room-unit-id");
  const roomUnitId = roomUnitIdRaw || null;
  const booking = await getBookingForStaff(bookingId);

  if (
    !bookingId ||
    !booking ||
    booking.id !== bookingId ||
    !isStaffCalendarManageableStay(booking)
  ) {
    redirect(calendarHrefFromFormData(formData, { month }));
  }

  const bookingMonth = month || booking.arrival_date.slice(0, 7);
  const bookingHref = calendarHrefFromFormData(formData, {
    month: bookingMonth,
    booking: bookingId,
  });
  const requestedRoomId = getValue(formData, "room-id");
  const staffRooms = await getStaffRooms();
  const typeChange = resolveRoomTypeChange({
    currentRoomId: booking.room_id,
    requestedRoomId,
    rooms: staffRooms.map((room) => ({ id: room.id, name: room.name })),
    formRoomUnitId: roomUnitId,
  });

  if (!typeChange.ok) {
    redirect(`${bookingHref}&error=invalid-room-type`);
  }

  const nextRoom = await getRoomForBooking(typeChange.roomId);
  if (!nextRoom) {
    redirect(`${bookingHref}&error=invalid-room-type`);
  }

  const effectiveRoomUnitId = typeChange.roomUnitId;

  if (guestName.length < 2) {
    redirect(`${bookingHref}&error=invalid-name`);
  }

  if (guestPhone && !isValidPhone(guestPhone)) {
    redirect(`${bookingHref}&error=invalid-phone`);
  }

  if (guestEmail !== walkInEmailFallback && !emailPattern.test(guestEmail)) {
    redirect(`${bookingHref}&error=invalid-email`);
  }

  const arrivalDate = parseDate(arrival);
  const departureDate = parseDate(departure);

  if (!arrivalDate || !departureDate || departureDate <= arrivalDate) {
    redirect(`${bookingHref}&error=invalid-dates`);
  }

  const nights = countStayNights(arrival, departure);
  if (nights === null || !isStayLengthAllowed(nights)) {
    redirect(`${bookingHref}&error=invalid-dates`);
  }

  // Already-sold stays can change door/type without a new inventory slot.
  // Park-and-swap needs that: parked holds still count as sold, so can-add-one
  // wrongly blocked moving a confirmed stay onto the other freed door/type.
  const dateRangeGrew =
    arrival < booking.arrival_date || departure > booking.departure_date;
  if (!bookingReservesRoom(booking) || dateRangeGrew) {
    const capacity = await checkStayCapacity(
      typeChange.roomId,
      arrival,
      departure,
      nextRoom.availableCount,
      { excludeBookingId: bookingId },
    );

    if (!capacity.ok) {
      if (capacity.reason === "verify-failed") {
        return { status: "error", error: "capacity-verify-failed" };
      }
      return { status: "error", error: "unavailable" };
    }
  }

  if (effectiveRoomUnitId) {
    const [{ units }, confirmed, channels] = await Promise.all([
      getStaffRoomUnits(),
      getConfirmedBookings(),
      getChannelReservations(),
    ]);
    const unit = getRoomUnitById(units, effectiveRoomUnitId);
    if (!unit || !isUnitEligibleForRoom(unit, typeChange.roomId)) {
      redirect(`${bookingHref}&error=invalid-room-number`);
    }

    const occupancies = [
      ...confirmed.bookings.map(occupancyFromBooking),
      ...channels.blocks.map(occupancyFromChannelBlock),
    ];
    const conflict = findUnitAssignmentConflict({
      units,
      unitId: effectiveRoomUnitId,
      arrivalDate: arrival,
      departureDate: departure,
      excludeId: bookingId,
      occupancies,
    });
    if (conflict) {
      redirect(`${bookingHref}&error=room-number-taken`);
    }
  }

  const customTotalRaw = getValue(formData, "custom-total").trim();
  let estimatedTotal: number;
  if (customTotalRaw) {
    const customTotal = parseMoneyAmount(customTotalRaw);
    if (customTotal === null) {
      redirect(`${bookingHref}&error=invalid-custom-total`);
    }
    estimatedTotal = customTotal;
  } else {
    estimatedTotal = (
      await quoteRoomStay(typeChange.roomId, nextRoom.rate, arrival, departure)
    ).total;
  }

  const bookingSourceRaw = getValue(formData, "booking-source");
  const bookingSource = parseBookingSource(bookingSourceRaw);
  if (bookingSourceRaw && !bookingSource) {
    redirect(`${bookingHref}&error=invalid-source`);
  }

  const bedResolution = resolveStaffBedSetup(getValue(formData, "bed-setup"));
  if (bedResolution.error || !bedResolution.bedSetup) {
    redirect(`${bookingHref}&error=invalid-bed`);
  }
  const bedSetup = bedResolution.bedSetup;

  const wantPaid = getValue(formData, "deposit-paid") === "1";
  const paidByCard = Boolean(booking.stripe_payment_intent_id);
  const isOtaPaid = isOtaBookingSource(bookingSource);
  const collectedViaRaw = getValue(formData, "payment-collected-via");
  const collectedVia = parsePaymentCollectedVia(collectedViaRaw);
  const wasPaid = Boolean(booking.deposit_paid_at);

  if (wantPaid && !paidByCard && !isOtaPaid && !collectedVia) {
    redirect(`${bookingHref}&error=payment-method`);
  }

  const depositPaidAt = wantPaid
    ? booking.deposit_paid_at ?? new Date().toISOString()
    : null;
  const depositAmount = wantPaid
    ? booking.deposit_amount ?? estimatedTotal
    : booking.deposit_amount;
  const paymentCollectedVia = wantPaid
    ? paidByCard || isOtaPaid
      ? null
      : collectedVia
    : null;
  const bankTransferClaimedAt = !wantPaid
    ? null
    : collectedVia === "thai_bank" && !isOtaPaid
      ? booking.bank_transfer_claimed_at ?? depositPaidAt
      : paidByCard || isOtaPaid
        ? booking.bank_transfer_claimed_at
        : null;

  const nextStaffNote = staffNote || null;

  const supabase = createStaffSupabaseClient();

  // Update core fields without room_unit_id first (avoids stale-column failures).
  const baseUpdate = {
    guest_name: guestName,
    guest_email: guestEmail,
    guest_phone: guestPhone,
    arrival_date: arrival,
    departure_date: departure,
    nights,
    estimated_total: estimatedTotal,
    booking_source: bookingSource,
    bed_setup: bedSetup,
    deposit_paid_at: depositPaidAt,
    deposit_amount: depositAmount,
    staff_note: nextStaffNote,
    bank_transfer_claimed_at: bankTransferClaimedAt,
    ...(typeChange.roomIdChanged
      ? {
          room_id: typeChange.roomId,
          room_name: typeChange.roomName,
        }
      : {}),
  };
  const withPaymentVia =
    !paidByCard || (!wantPaid && wasPaid)
      ? { ...baseUpdate, payment_collected_via: paymentCollectedVia }
      : baseUpdate;

  let { error } = await supabase
    .from("booking_requests")
    .update(withPaymentVia)
    .eq("id", bookingId);

  if (
    error &&
    /payment_collected_via|schema cache|Could not find/i.test(error.message)
  ) {
    ({ error } = await supabase
      .from("booking_requests")
      .update(baseUpdate)
      .eq("id", bookingId));
  }

  if (error) {
    if (error.message.includes("booking_requests_nights_check")) {
      redirect(`${bookingHref}&error=invalid-dates`);
    }
    redirect(appendCalendarError(bookingHref, "save-failed", error.message));
  }

  // Former walk-ins get a conversation link once a real guest email is saved.
  if (guestHasConversationLink(guestEmail)) {
    const token = await ensureConversationToken(bookingId);
    if (!token) {
      redirect(`${bookingHref}&error=conversation-token`);
    }
  }

  const { error: unitError } = await supabase.rpc("staff_set_booking_room_unit", {
    p_booking_id: bookingId,
    p_room_unit_id: effectiveRoomUnitId,
  });

  if (unitError) {
    if (/Could not find the function|schema cache|PGRST202/i.test(unitError.message)) {
      const { error: fallbackError } = await supabase
        .from("booking_requests")
        .update({ room_unit_id: effectiveRoomUnitId })
        .eq("id", bookingId);

      if (fallbackError) {
        const classified = classifyRoomUnitSaveError(fallbackError.message);
        redirect(
          appendCalendarError(
            bookingHref,
            classified.code === "room-unit-cache" ? "room-unit-rpc" : classified.code,
            classified.code === "room-unit-cache"
              ? "Run supabase/schema.sql in the SQL editor, then try again."
              : classified.detail,
          ),
        );
      }
    } else if (/room_unit_not_found/i.test(unitError.message)) {
      redirect(
        appendCalendarError(
          bookingHref,
          "invalid-room-number",
          "That door number is not in room_units.",
        ),
      );
    } else if (!/booking_not_found/i.test(unitError.message)) {
      redirect(appendCalendarError(bookingHref, "save-failed", unitError.message));
    }
  }

  revalidatePath("/staff/calendar");
  revalidatePath("/staff/reservations");
  // Return a board URL for the client — omit booking so Save changes closes
  // the detail panel (same pattern as new booking Save).
  return {
    status: "redirect",
    redirectTo: calendarHrefFromFormData(formData, {
      month: arrival.slice(0, 7),
      extras: {
        saved: "1",
      },
    }),
  };
}

export async function updateInboxBookingRoomType(formData: FormData) {
  await requireStaffCalendarWrite();

  const bookingId = getValue(formData, "booking-id");
  const requestedRoomId = getValue(formData, "room-id");
  const booking = await getBookingForStaff(bookingId);
  const inboxHref = bookingId
    ? `/staff/transfers?booking=${encodeURIComponent(bookingId)}`
    : "/staff/transfers";

  if (!booking || booking.status === "declined") {
    redirect("/staff/transfers");
  }

  const staffRooms = await getStaffRooms();
  const typeChange = resolveRoomTypeChange({
    currentRoomId: booking.room_id,
    requestedRoomId,
    rooms: staffRooms.map((room) => ({ id: room.id, name: room.name })),
    formRoomUnitId: booking.room_unit_id,
  });

  if (!typeChange.ok) {
    redirect(`${inboxHref}&error=invalid-room-type`);
  }

  if (!typeChange.roomIdChanged) {
    redirect(inboxHref);
  }

  const nextRoom = await getRoomForBooking(typeChange.roomId);
  if (!nextRoom) {
    redirect(`${inboxHref}&error=invalid-room-type`);
  }

  const supabase = createStaffSupabaseClient();
  const { error } = await supabase
    .from("booking_requests")
    .update({
      room_id: typeChange.roomId,
      room_name: typeChange.roomName,
      room_unit_id: null,
    })
    .eq("id", bookingId);

  if (error) {
    redirect(`${inboxHref}&error=save-failed`);
  }

  revalidatePath("/staff");
  revalidatePath("/staff/calendar");
  redirect(`${inboxHref}&saved=1`);
}

/** Quick door-number assign from the Needs room # timeline row. */
export async function assignStayRoomUnit(formData: FormData) {
  await requireStaffCalendarWrite();

  const kind = getValue(formData, "kind");
  const stayId = getValue(formData, "stay-id");
  const month = getValue(formData, "month");
  const roomUnitId = getValue(formData, "room-unit-id");
  const guestLabel = getValue(formData, "guest-label");
  const monthKey = month || new Date().toISOString().slice(0, 7);
  const fallbackHref = calendarHrefFromFormData(formData, { month: monthKey });

  const assignedRedirect = (guest: string, unitNumber: string) =>
    calendarHrefFromFormData(formData, {
      month: monthKey,
      extras: {
        saved: "room-assigned",
        assignGuest: guest.slice(0, 80),
        assignUnit: unitNumber,
      },
    });

  if (!stayId || !roomUnitId || (kind !== "booking" && kind !== "channel")) {
    redirect(fallbackHref);
  }

  // Look the stay up by id. getConfirmedBookings() only returns the oldest 300
  // rows, so recent unassigned stays never matched and this dropdown did nothing.
  const [{ units }, booking, roomBlock] = await Promise.all([
    getStaffRoomUnits(),
    kind === "booking" ? getStaffBookingById(stayId) : Promise.resolve(null),
    kind === "channel" ? getRoomBlockById(stayId) : Promise.resolve(null),
  ]);

  if (kind === "booking") {
    if (!booking) {
      redirect(appendCalendarError(fallbackHref, "invalid-stay"));
    }

    if (!isStaffCalendarManageableStay(booking)) {
      redirect(appendCalendarError(fallbackHref, "invalid-stay"));
    }

    const unit = getRoomUnitById(units, roomUnitId);
    const nextRoomId = roomIdForDoorAssign(
      {
        id: stayId,
        roomId: booking.roomId,
        roomUnitId: booking.roomUnitId,
        arrivalDate: booking.arrivalDate,
        departureDate: booking.departureDate,
      },
      roomUnitId,
      units,
    );
    if (!unit || !nextRoomId) {
      redirect(appendCalendarError(fallbackHref, "invalid-room-number"));
    }

    const nightEnd = addIsoDays(booking.departureDate, -1);
    const [confirmed, channels] = await Promise.all([
      getConfirmedBookingsOverlappingRange(booking.arrivalDate, nightEnd),
      getChannelBlocksOverlappingRange(booking.arrivalDate, nightEnd),
    ]);
    const occupancies = [
      ...confirmed.bookings.map(occupancyFromBooking),
      ...channels.blocks.map(occupancyFromChannelBlock),
    ];

    const conflict = findUnitAssignmentConflict({
      units,
      unitId: roomUnitId,
      arrivalDate: booking.arrivalDate,
      departureDate: booking.departureDate,
      excludeId: stayId,
      occupancies,
    });
    if (conflict) {
      redirect(appendCalendarError(fallbackHref, "room-number-taken", conflict.error));
    }

    const assignError = await setBookingRoomUnitId(
      stayId,
      roomUnitId,
      nextRoomId !== booking.roomId ? nextRoomId : null,
    );
    if (assignError) {
      redirect(appendCalendarError(fallbackHref, "save-failed", assignError));
    }

    revalidatePath("/staff/calendar");
    redirect(assignedRedirect(guestLabel || booking.guest, unit.number));
  }

  const channel =
    roomBlock && isChannelReservation(roomBlock) ? roomBlock : null;
  if (!channel) {
    redirect(appendCalendarError(fallbackHref, "invalid-stay"));
  }

  const unit = getRoomUnitById(units, roomUnitId);
  if (!unit || !isUnitEligibleForRoom(unit, channel.roomId)) {
    redirect(appendCalendarError(fallbackHref, "invalid-room-number"));
  }

  const nightEnd = addIsoDays(channel.endDate, -1);
  const [confirmed, channels] = await Promise.all([
    getConfirmedBookingsOverlappingRange(channel.startDate, nightEnd),
    getChannelBlocksOverlappingRange(channel.startDate, nightEnd),
  ]);
  const occupancies = [
    ...confirmed.bookings.map(occupancyFromBooking),
    ...channels.blocks.map(occupancyFromChannelBlock),
  ];

  const conflict = findUnitAssignmentConflict({
    units,
    unitId: roomUnitId,
    arrivalDate: channel.startDate,
    departureDate: channel.endDate,
    excludeId: stayId,
    occupancies,
  });
  if (conflict) {
    redirect(appendCalendarError(fallbackHref, "room-number-taken", conflict.error));
  }

  const supabase = createStaffSupabaseClient();
  const { error: rpcError } = await supabase.rpc("staff_update_channel_reservation", {
    p_block_id: stayId,
    p_guest_name: channel.guestName || null,
    p_guest_email: channel.guestEmail || null,
    p_guest_phone: channel.guestPhone || null,
    p_start_date: channel.startDate,
    p_end_date: channel.endDate,
    p_staff_note: channel.staffNote || null,
    p_room_unit_id: roomUnitId,
  });

  if (rpcError) {
    if (/Could not find the function|schema cache|PGRST202/i.test(rpcError.message)) {
      const { error: fallbackError } = await supabase
        .from("room_blocks")
        .update({ room_unit_id: roomUnitId })
        .eq("id", stayId);
      if (fallbackError) {
        const classified = classifyRoomUnitSaveError(fallbackError.message);
        redirect(
          appendCalendarError(
            fallbackHref,
            classified.code === "room-unit-cache" ? "room-unit-rpc" : classified.code,
            classified.detail,
          ),
        );
      }
    } else {
      redirect(appendCalendarError(fallbackHref, "save-failed", rpcError.message));
    }
  }

  revalidatePath("/staff/calendar");
  redirect(
    assignedRedirect(
      guestLabel || channel.guestName || channel.channelLabel || "Guest",
      unit.number,
    ),
  );
}

async function setBookingRoomUnitId(
  bookingId: string,
  roomUnitId: string | null,
  roomId?: string | null,
) {
  const supabase = createStaffSupabaseClient();
  let roomName: string | null = null;
  if (roomId) {
    const room = await getRoomForBooking(roomId);
    if (!room) {
      return "That room type is not set up.";
    }
    roomName = room.name;
  }

  if (roomUnitId && !roomId) {
    const { error: unitError } = await supabase.rpc("staff_set_booking_room_unit", {
      p_booking_id: bookingId,
      p_room_unit_id: roomUnitId,
    });
    if (!unitError) {
      return null;
    }
    if (!/Could not find the function|schema cache|PGRST202/i.test(unitError.message)) {
      return unitError.message;
    }
  }

  const { error } = await supabase
    .from("booking_requests")
    .update({
      room_unit_id: roomUnitId,
      ...(roomId && roomName
        ? { room_id: roomId, room_name: roomName }
        : {}),
    })
    .eq("id", bookingId);
  return error?.message ?? null;
}

/** Drag a calendar booking onto a door, another booking, or No #. */
export async function applyCalendarDoorDrop(formData: FormData) {
  await requireStaffCalendarWrite();

  const sourceId = getValue(formData, "source-booking-id");
  const targetType = getValue(formData, "target-type");
  const targetBookingId = getValue(formData, "target-booking-id");
  const targetUnitId = getValue(formData, "target-unit-id");
  const month = getValue(formData, "month");
  const monthKey = month || new Date().toISOString().slice(0, 7);
  const fallbackHref = calendarHrefFromFormData(formData, { month: monthKey });

  if (!sourceId) {
    redirect(fallbackHref);
  }

  const sourceBooking = await getStaffBookingById(sourceId);
  if (!sourceBooking || !isStaffCalendarManageableStay(sourceBooking)) {
    redirect(appendCalendarError(fallbackHref, "invalid-stay"));
  }

  let targetBooking =
    targetType === "booking" && targetBookingId
      ? await getStaffBookingById(targetBookingId)
      : null;
  if (targetType === "booking") {
    if (!targetBooking || !isStaffCalendarManageableStay(targetBooking)) {
      redirect(appendCalendarError(fallbackHref, "invalid-stay"));
    }
  }

  const rangeEnd = addIsoDays(
    targetBooking && targetBooking.departureDate > sourceBooking.departureDate
      ? targetBooking.departureDate
      : sourceBooking.departureDate,
    -1,
  );
  const rangeArrival =
    targetBooking && targetBooking.arrivalDate < sourceBooking.arrivalDate
      ? targetBooking.arrivalDate
      : sourceBooking.arrivalDate;

  const [{ units }, confirmed, channels] = await Promise.all([
    getStaffRoomUnits(),
    getConfirmedBookingsOverlappingRange(rangeArrival, rangeEnd),
    getChannelBlocksOverlappingRange(rangeArrival, rangeEnd),
  ]);
  const occupancies = [
    ...confirmed.bookings.map(occupancyFromBooking),
    ...channels.blocks.map(occupancyFromChannelBlock),
  ];

  const source = {
    id: sourceBooking.databaseId ?? sourceId,
    roomId: sourceBooking.roomId,
    roomUnitId: sourceBooking.roomUnitId,
    arrivalDate: sourceBooking.arrivalDate,
    departureDate: sourceBooking.departureDate,
  };

  const plan = resolveCalendarDoorDrop({
    source,
    target:
      targetType === "unassign"
        ? { type: "unassign" }
        : targetType === "unit"
          ? { type: "unit", unitId: targetUnitId }
          : {
              type: "booking",
              stay: {
                id: targetBooking!.databaseId ?? targetBookingId,
                roomId: targetBooking!.roomId,
                roomUnitId: targetBooking!.roomUnitId,
                arrivalDate: targetBooking!.arrivalDate,
                departureDate: targetBooking!.departureDate,
              },
            },
    units,
    occupancies,
  });

  if (plan.action === "noop") {
    redirect(fallbackHref);
  }
  if (plan.action === "reject") {
    redirect(
      appendCalendarError(
        fallbackHref,
        plan.reason === "conflict" ? "room-number-taken" : "invalid-room-number",
      ),
    );
  }

  if (plan.action === "assign") {
    const errorMessage = await setBookingRoomUnitId(
      plan.bookingId,
      plan.unitId,
      plan.roomId,
    );
    if (errorMessage) {
      redirect(appendCalendarError(fallbackHref, "save-failed", errorMessage));
    }
  } else if (plan.action === "unassign") {
    const errorMessage = await setBookingRoomUnitId(plan.bookingId, null);
    if (errorMessage) {
      redirect(appendCalendarError(fallbackHref, "save-failed", errorMessage));
    }
  } else if (plan.action === "replace") {
    const displaceError = await setBookingRoomUnitId(plan.displacedId, null);
    if (displaceError) {
      redirect(appendCalendarError(fallbackHref, "save-failed", displaceError));
    }
    const assignError = await setBookingRoomUnitId(
      plan.sourceId,
      plan.unitId,
      plan.roomId,
    );
    if (assignError) {
      redirect(appendCalendarError(fallbackHref, "save-failed", assignError));
    }
  } else if (plan.action === "swap") {
    // Clear one door first so a unique/check constraint cannot block the swap.
    const clearError = await setBookingRoomUnitId(plan.sourceId, null);
    if (clearError) {
      redirect(appendCalendarError(fallbackHref, "save-failed", clearError));
    }
    const moveTargetError = await setBookingRoomUnitId(
      plan.targetId,
      plan.sourceUnitId,
      plan.targetRoomId,
    );
    if (moveTargetError) {
      await setBookingRoomUnitId(plan.sourceId, plan.sourceUnitId);
      redirect(appendCalendarError(fallbackHref, "save-failed", moveTargetError));
    }
    const moveSourceError = await setBookingRoomUnitId(
      plan.sourceId,
      plan.targetUnitId,
      plan.sourceRoomId,
    );
    if (moveSourceError) {
      await setBookingRoomUnitId(plan.targetId, plan.targetUnitId);
      await setBookingRoomUnitId(plan.sourceId, plan.sourceUnitId);
      redirect(appendCalendarError(fallbackHref, "save-failed", moveSourceError));
    }
  }

  revalidatePath("/");
  revalidatePath("/staff/calendar");
  redirect(
    calendarHrefFromFormData(formData, {
      month: monthKey,
      booking: sourceId,
      extras: { saved: "door-drop" },
    }),
  );
}

async function refundCardPaymentKeepingCharge(
  booking: BookingRequestRow,
): Promise<
  | { ok: true; already: boolean; refundMajor: number; keptMajor: number }
  | { ok: false }
> {
  if (!booking.stripe_payment_intent_id || !hasStripeConfig()) {
    return { ok: false };
  }

  try {
    const stripe = getStripe();
    const prior = await stripe.refunds.list({
      payment_intent: booking.stripe_payment_intent_id,
      limit: 100,
    });
    const intent = await stripe.paymentIntents.retrieve(booking.stripe_payment_intent_id);
    const covered = prior.data
      .filter((refund) => refund.status === "succeeded" || refund.status === "pending")
      .reduce((sum, refund) => sum + refund.amount, 0);
    const metaStay = Number(intent.metadata?.stay_total);
    const stayMajor =
      Number.isFinite(metaStay) && metaStay > 0
        ? metaStay
        : Math.max(0, Math.round(booking.deposit_amount ?? booking.estimated_total ?? 0));
    // Always refund stay only — never the 6% bank charge.
    const decision = cardRefundKeepingCharge({
      amountReceivedMinor: intent.amount_received,
      alreadyRefundedMinor: covered,
      stayTotalMajor: stayMajor,
    });
    const keptMajor = decision.keptChargeMinor / 100;

    if (decision.action === "done") {
      return { ok: true, already: true, refundMajor: 0, keptMajor };
    }

    await stripe.refunds.create({
      payment_intent: booking.stripe_payment_intent_id,
      amount: decision.amountMinor,
      metadata: {
        booking_id: booking.id,
        kind: "stay-refund",
        kept_charge: String(keptMajor),
      },
    });

    return {
      ok: true,
      already: false,
      refundMajor: decision.amountMinor / 100,
      keptMajor,
    };
  } catch (error) {
    if (!isStripeChargeAlreadyRefunded(error)) {
      return { ok: false };
    }
    return { ok: true, already: true, refundMajor: 0, keptMajor: 0 };
  }
}

export async function declineBookingRequest(formData: FormData) {
  await requireStaffCalendarWrite();

  const bookingId = getValue(formData, "booking-id");
  const message =
    getValue(formData, "staff-message") ||
    "Thank you for your request. We are sorry, but this room is not available for those dates. Reply with flexible dates and we can help find another option.";

  const booking = await getBookingForStaff(bookingId);
  if (!booking) {
    return;
  }

  if (booking.deposit_paid_at && booking.stripe_payment_intent_id && hasStripeConfig()) {
    const cardRefund = await refundCardPaymentKeepingCharge(booking);
    if (!cardRefund.ok) {
      redirect(
        `/staff/transfers?booking=${encodeURIComponent(bookingId)}&error=refund-failed`,
      );
    }
    const settings = await getPropertySettings();
    const refundAmount = cardRefund.already
      ? (booking.deposit_amount ?? booking.estimated_total)
      : cardRefund.refundMajor;
    await sendStaffStayChangeEmail({
      kind: "refund-card",
      refundReason: "declined",
      guestName: booking.guest_name,
      guestEmail: booking.guest_email,
      roomName: booking.room_name,
      arrivalDate: booking.arrival_date,
      departureDate: booking.departure_date,
      pendingRoomName: null,
      pendingArrivalDate: null,
      pendingDepartureDate: null,
      amountLabel:
        refundAmount > 0 ? formatMoneySuffix(refundAmount, settings.currency) : null,
      keptChargeLabel:
        cardRefund.keptMajor > 0
          ? formatMoneySuffix(cardRefund.keptMajor, settings.currency)
          : null,
      chatUrl: booking.conversation_token
        ? getGuestChatUrl(booking.conversation_token)
        : null,
    }).catch(() => null);
    await releaseBookingReservation(bookingId);
  } else if (booking.deposit_paid_at) {
    const settings = await getPropertySettings();
    const refundAmount = booking.deposit_amount ?? booking.estimated_total;
    await sendStaffStayChangeEmail({
      kind: "refund-to-send",
      refundReason: "declined",
      guestName: booking.guest_name,
      guestEmail: booking.guest_email,
      roomName: booking.room_name,
      arrivalDate: booking.arrival_date,
      departureDate: booking.departure_date,
      pendingRoomName: null,
      pendingArrivalDate: null,
      pendingDepartureDate: null,
      amountLabel:
        refundAmount > 0 ? formatMoneySuffix(refundAmount, settings.currency) : null,
      chatUrl: booking.conversation_token
        ? getGuestChatUrl(booking.conversation_token)
        : null,
    }).catch(() => null);
  }

  if (booking.guest_email !== "walk-in@kamala.local") {
    await sendGuestBookingEmail({
      to: booking.guest_email,
      subject: "Update about your Kamala booking request",
      body: message,
    });
  }

  const supabase = createStaffSupabaseClient();
  await supabase.from("booking_requests").delete().eq("id", bookingId);

  after(() =>
    import("@/lib/staff-desk-notifications")
      .then(({ recordStaffDeskNotification }) =>
        recordStaffDeskNotification({
          kind: "booking_cancelled",
          title: `${booking.guest_name} · cancelled`,
          body: `${booking.room_name} · ${booking.arrival_date} → ${booking.departure_date}`,
          bookingId,
          stayArrival: booking.arrival_date,
          stayDeparture: booking.departure_date,
          href: "/staff/transfers",
        }),
      )
      .catch(() => null),
  );

  revalidatePath("/");
  revalidatePath("/staff");
  revalidatePath("/staff/transfers");
  revalidatePath("/staff/calendar");
  redirect("/staff/transfers");
}

type StayRefundOutcome = "card" | "card-already" | "bank" | "failed" | "skipped";

async function refundPaidStay(
  booking: BookingRequestRow,
  reason: "declined" | "cancelled",
  options: { notifyGuest: boolean },
): Promise<StayRefundOutcome> {
  if (!booking.deposit_paid_at) {
    return "skipped";
  }

  const settings = await getPropertySettings();
  const stayAmount = booking.deposit_amount ?? booking.estimated_total ?? 0;
  let amountLabel =
    stayAmount > 0 ? formatMoneySuffix(stayAmount, settings.currency) : null;
  let keptChargeLabel: string | null = null;
  const chatUrl = booking.conversation_token
    ? getGuestChatUrl(booking.conversation_token)
    : null;
  const mail = {
    refundReason: reason,
    guestName: booking.guest_name,
    guestEmail: booking.guest_email,
    roomName: booking.room_name,
    arrivalDate: booking.arrival_date,
    departureDate: booking.departure_date,
    pendingRoomName: null,
    pendingArrivalDate: null,
    pendingDepartureDate: null,
    amountLabel,
    keptChargeLabel,
    chatUrl,
  };

  if (booking.stripe_payment_intent_id) {
    const cardRefund = await refundCardPaymentKeepingCharge(booking);
    if (!cardRefund.ok) {
      return "failed";
    }
    if (cardRefund.already) {
      return "card-already";
    }

    amountLabel =
      cardRefund.refundMajor > 0
        ? formatMoneySuffix(cardRefund.refundMajor, settings.currency)
        : amountLabel;
    keptChargeLabel =
      cardRefund.keptMajor > 0
        ? formatMoneySuffix(cardRefund.keptMajor, settings.currency)
        : null;

    await sendStaffStayChangeEmail({
      kind: "refund-card",
      refundReason: reason,
      guestName: booking.guest_name,
      guestEmail: booking.guest_email,
      roomName: booking.room_name,
      arrivalDate: booking.arrival_date,
      departureDate: booking.departure_date,
      pendingRoomName: null,
      pendingArrivalDate: null,
      pendingDepartureDate: null,
      amountLabel,
      keptChargeLabel,
      chatUrl,
    }).catch(() => null);

    if (options.notifyGuest && amountLabel) {
      await recordStaffChatMessage({
        booking: { ...booking, status: "declined" },
        body: guestCardRefundSentence(amountLabel, keptChargeLabel),
      }).catch(() => null);
    }

    return "card";
  }

  await sendStaffStayChangeEmail({
    kind: "refund-to-send",
    ...mail,
  }).catch(() => null);

  if (options.notifyGuest && amountLabel) {
    await recordStaffChatMessage({
      booking: { ...booking, status: "declined" },
      body: guestBankRefundSentence(amountLabel),
    }).catch(() => null);
  }

  return "bank";
}

export async function refundClosedBooking(formData: FormData) {
  await requireStaffCalendarWrite();

  const bookingId = getValue(formData, "booking-id");
  const back = bookingId
    ? `/staff/transfers?booking=${encodeURIComponent(bookingId)}`
    : "/staff/transfers";
  const booking = bookingId ? await getBookingForStaff(bookingId) : null;

  if (!booking || booking.status !== "declined" || !booking.deposit_paid_at) {
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=refund-closed-failed`);
  }

  const outcome = await refundPaidStay(booking, "cancelled", {
    notifyGuest: true,
  });
  if (outcome === "failed" || outcome === "skipped") {
    redirect(`${back}&error=refund-closed-failed`);
  }

  if ((booking.refund_due ?? 0) > 0) {
    await createStaffSupabaseClient()
      .from("booking_requests")
      .update({ refund_due: 0 })
      .eq("id", bookingId);
  }

  revalidatePath("/staff");
  revalidatePath("/staff/calendar");
  redirect(`${back}&refund=${outcome}`);
}

export async function cancelConfirmedBooking(
  bookingId: string,
  month: string,
  formData: FormData,
) {
  await requireStaffCalendarWrite();

  const bookingHref = calendarHrefFromFormData(formData, {
    month,
    booking: bookingId || undefined,
  });
  const calendarHref = calendarHrefFromFormData(formData, { month });

  const booking = await getBookingForStaff(bookingId);

  if (!bookingId || !booking || booking.id !== bookingId) {
    redirect(
      appendCalendarError(calendarHref, "save-failed", "That stay could not be found."),
    );
  }

  if (!isStaffCalendarManageableStay(booking)) {
    redirect(
      appendCalendarError(
        bookingHref,
        "save-failed",
        "This stay cannot be cancelled from the calendar.",
      ),
    );
  }

  if (booking.status === "declined") {
    redirect(calendarHref);
  }

  const paid = Boolean(booking.deposit_paid_at);
  const supabase = createStaffSupabaseClient();

  // Unpaid / wrong entry: wipe the booking so staff can start again cleanly.
  if (!paid) {
    if (booking.stripe_payment_intent_id) {
      await cancelPaymentIntentBestEffort(booking.stripe_payment_intent_id);
    }
    if (booking.discount_code_id) {
      await releaseDiscountCodeUse(booking.discount_code_id);
    }
    await releaseBookingReservation(bookingId);

    const { error: deleteError } = await supabase
      .from("booking_requests")
      .delete()
      .eq("id", bookingId);

    if (deleteError) {
      redirect(appendCalendarError(bookingHref, "save-failed", deleteError.message));
    }

    revalidatePath("/");
    revalidatePath("/staff");
    revalidatePath("/staff/calendar");
    revalidatePath("/staff/reservations");
    redirect(
      calendarHrefFromFormData(formData, {
        month,
        extras: { removed: "1" },
      }),
    );
  }

  const stayEndReason = parseStayEndReason(getValue(formData, "stay-end-reason"));
  if (!stayEndReason) {
    redirect(
      calendarHrefFromFormData(formData, {
        month,
        booking: bookingId,
        extras: { error: "cancel-reason" },
      }),
    );
  }

  const paidByCard = Boolean(booking.stripe_payment_intent_id);
  const collectedVia = parsePaymentCollectedVia(booking.payment_collected_via);
  const cancelAndRefund = getValue(formData, "refund-payment") === "1";
  const stayAmount = resolveBookingStayTotal({
    depositAmount: booking.deposit_amount,
    estimatedTotal: booking.estimated_total ?? 0,
  });
  const amountLabel =
    stayAmount > 0
      ? formatMoneySuffix(stayAmount, (await getPropertySettings()).currency)
      : null;
  const chatUrl = booking.conversation_token
    ? getGuestChatUrl(booking.conversation_token)
    : null;
  const transfersUrl = `${getSiteUrl()}/staff/transfers?booking=${encodeURIComponent(bookingId)}&refund=needed`;

  // Cancel & refund: Stripe now; Thai bank → Transfers + waiting email.
  // Plain Cancel: close stay and queue Transfers for a later refund (no auto Stripe).
  // Cash, and any OTA source: close only. The channel refunds the guest.
  let refundOutcome: StayRefundOutcome = "skipped";
  const isCash = collectedVia === "cash";
  const isOta = isOtaBookingSource(parseBookingSource(booking.booking_source));
  const skipTransfers = isCash || isOta;
  const handoffRefundDue =
    !skipTransfers && stayAmount > 0 && (cancelAndRefund ? !paidByCard : true);

  if (cancelAndRefund && paidByCard && !isOta) {
    refundOutcome = await refundPaidStay(booking, "cancelled", {
      notifyGuest: true,
    });
    if (refundOutcome === "failed") {
      redirect(
        appendCalendarError(
          bookingHref,
          "refund-failed",
          "The stay is still on the calendar.",
        ),
      );
    }
  }

  await releaseBookingReservation(bookingId);

  const declinePayload: {
    status: "declined";
    stay_end_reason: typeof stayEndReason;
    refund_due?: number;
  } = {
    status: "declined",
    stay_end_reason: stayEndReason,
  };
  if (handoffRefundDue) {
    declinePayload.refund_due = stayAmount;
  }

  const { error } = await supabase
    .from("booking_requests")
    .update(declinePayload)
    .eq("id", bookingId);

  if (error) {
    // Older DBs may lack stay_end_reason / refund_due — still remove the stay.
    const fallbackPayload: { status: "declined"; refund_due?: number } = {
      status: "declined",
    };
    if (handoffRefundDue) {
      fallbackPayload.refund_due = stayAmount;
    }
    if (/stay_end_reason|refund_due|schema cache|Could not find/i.test(error.message)) {
      const { error: fallbackError } = await supabase
        .from("booking_requests")
        .update(fallbackPayload)
        .eq("id", bookingId);

      if (fallbackError) {
        const { error: bareError } = await supabase
          .from("booking_requests")
          .update({ status: "declined" })
          .eq("id", bookingId);
        if (bareError) {
          redirect(appendCalendarError(bookingHref, "save-failed", bareError.message));
        }
      }
    } else {
      redirect(appendCalendarError(bookingHref, "save-failed", error.message));
    }
  }

  if (cancelAndRefund && handoffRefundDue) {
    await sendStaffStayChangeEmail({
      kind: "refund-waiting",
      refundReason: "cancelled",
      guestName: booking.guest_name,
      guestEmail: booking.guest_email,
      roomName: booking.room_name,
      arrivalDate: booking.arrival_date,
      departureDate: booking.departure_date,
      pendingRoomName: null,
      pendingArrivalDate: null,
      pendingDepartureDate: null,
      amountLabel,
      chatUrl,
      staffUrl: transfersUrl,
    }).catch(() => null);
  }

  revalidatePath("/");
  revalidatePath("/staff");
  revalidatePath("/staff/calendar");
  revalidatePath("/staff/reservations");

  if (handoffRefundDue) {
    redirect(`/staff/transfers?booking=${encodeURIComponent(bookingId)}&refund=needed`);
  }

  if (refundOutcome !== "skipped") {
    redirect(
      calendarHrefFromFormData(formData, {
        month,
        extras: { refund: refundOutcome },
      }),
    );
  }

  redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { cancelled: "1" },
    }),
  );
}

const walkInEmailFallback = "walk-in@kamala.local";

function formatBookingEmailDate(iso: string) {
  const parsed = new Date(`${iso}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }

  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export type WalkInBookingState = {
  status: "idle" | "error" | "redirect";
  error?: string;
  /** Client navigates here after a successful create (avoids redirect()+useActionState miss). */
  redirectTo?: string;
  values: {
    guestName: string;
    guestPhone: string;
    guestEmail: string;
    arrival: string;
    departure: string;
    staffNote: string;
    customTotal: string;
    bookingSource: string;
    bedSetup: string;
    depositPaid: boolean;
    paymentCollectedVia: string;
    showEmail: boolean;
    showTotal: boolean;
  };
};

function walkInValuesFromForm(formData: FormData, fallbackArrival: string) {
  const guestEmail = getValue(formData, "guest-email");
  const customTotal = getValue(formData, "custom-total");
  return {
    guestName: getValue(formData, "guest-name"),
    guestPhone: getValue(formData, "guest-phone"),
    guestEmail,
    arrival: getValue(formData, "arrival") || fallbackArrival,
    departure: getValue(formData, "departure"),
    staffNote: getValue(formData, "staff-note"),
    customTotal,
    bookingSource: getValue(formData, "booking-source") || "walk-in",
    bedSetup: getValue(formData, "bed-setup"),
    depositPaid: getValue(formData, "deposit-paid") === "1",
    paymentCollectedVia: getValue(formData, "payment-collected-via"),
    showEmail: Boolean(guestEmail) || getValue(formData, "show-email") === "1",
    showTotal: Boolean(customTotal) || getValue(formData, "show-total") === "1",
  };
}

function walkInError(
  error: string,
  formData: FormData,
  fallbackArrival: string,
): WalkInBookingState {
  return {
    status: "error",
    error,
    values: walkInValuesFromForm(formData, fallbackArrival),
  };
}

export async function createWalkInBooking(
  _previousState: WalkInBookingState,
  formData: FormData,
): Promise<WalkInBookingState> {
  await requireStaffCalendarWrite();

  const roomId = getValue(formData, "room-id");
  const guestName = getValue(formData, "guest-name");
  const guestPhone = getValue(formData, "guest-phone");
  const guestEmail = getValue(formData, "guest-email").toLowerCase() || walkInEmailFallback;
  const arrival = getValue(formData, "arrival");
  const departure = getValue(formData, "departure");
  const staffNote = getValue(formData, "staff-note");
  const arrivalDate = parseDate(arrival);
  const departureDate = parseDate(departure);
  const fallbackArrival = arrival || getValue(formData, "date") || "";

  // Field shape first: a typo should never cost a database round trip.
  if (!arrivalDate || !departureDate || departureDate <= arrivalDate) {
    return walkInError("invalid-dates", formData, fallbackArrival);
  }

  const nights = countStayNights(arrival, departure);
  if (nights === null || !isStayLengthAllowed(nights)) {
    return walkInError("invalid-dates", formData, arrival);
  }

  if (guestName.length < 2) {
    return walkInError("invalid-name", formData, arrival);
  }

  if (guestEmail !== walkInEmailFallback && !emailPattern.test(guestEmail)) {
    return walkInError("invalid-email", formData, arrival);
  }

  if (guestPhone && !isValidPhone(guestPhone)) {
    return walkInError("invalid-phone", formData, arrival);
  }

  const bookingSourceRaw = getValue(formData, "booking-source") || "walk-in";
  const bookingSource = parseBookingSource(bookingSourceRaw);
  if (!bookingSource) {
    return walkInError("invalid-source", formData, arrival);
  }

  const bedResolution = resolveStaffBedSetup(getValue(formData, "bed-setup"));
  if (bedResolution.error || !bedResolution.bedSetup) {
    return walkInError("invalid-bed", formData, arrival);
  }
  const bedSetup = bedResolution.bedSetup;

  const customTotalRaw = getValue(formData, "custom-total").trim();
  let customTotal: number | null = null;
  if (customTotalRaw) {
    customTotal = parseMoneyAmount(customTotalRaw);
    if (customTotal === null) {
      return walkInError("invalid-custom-total", formData, arrival);
    }
  }

  const room = await getRoomForBooking(roomId);
  if (!room) {
    return walkInError("invalid-room", formData, arrival);
  }

  const depositPaid = getValue(formData, "deposit-paid") === "1";
  const isOtaPaid = isOtaBookingSource(bookingSource);
  const collectedVia = parsePaymentCollectedVia(
    getValue(formData, "payment-collected-via"),
  );
  if (depositPaid && !isOtaPaid && !collectedVia) {
    return walkInError("payment-method", formData, arrival);
  }
  const paidAt = depositPaid ? new Date().toISOString() : null;
  const requestedRoomUnitId = getValue(formData, "room-unit-id");

  // Capacity, doors, and pricing are independent reads: one wait, not four.
  const [capacity, { units }, confirmed, channels, quote] = await Promise.all([
    checkStayCapacity(room.id, arrival, departure, room.availableCount),
    getStaffRoomUnits(),
    getConfirmedBookings(),
    getChannelReservations(),
    customTotal === null
      ? quoteRoomStay(room.id, room.rate, arrival, departure)
      : Promise.resolve(null),
  ]);

  if (!capacity.ok) {
    if (capacity.reason === "verify-failed") {
      return walkInError("capacity-verify-failed", formData, arrival);
    }
    return walkInError("unavailable", formData, arrival);
  }

  const estimatedTotal = customTotal ?? quote?.total ?? 0;
  const occupancies = [
    ...confirmed.bookings.map(occupancyFromBooking),
    ...channels.blocks.map(occupancyFromChannelBlock),
  ];

  let assignRoomUnitId: string | null = null;
  // A door staff picked is part of the booking; a door we picked for them is a
  // convenience, and the two deserve different treatment if assignment fails.
  let doorWasAutoPicked = false;
  if (requestedRoomUnitId) {
    const unit = getRoomUnitById(units, requestedRoomUnitId);
    if (!unit || !isUnitEligibleForRoom(unit, room.id)) {
      return walkInError("invalid-room-number", formData, arrival);
    }
    const conflict = findUnitAssignmentConflict({
      units,
      unitId: requestedRoomUnitId,
      arrivalDate: arrival,
      departureDate: departure,
      occupancies,
    });
    if (conflict) {
      return walkInError("room-number-taken", formData, arrival);
    }
    assignRoomUnitId = requestedRoomUnitId;
  } else {
    // Staff booked the room type, not a door. We already know which doors are
    // free for these nights, so take the first one instead of saving the stay
    // as "Needs room #" and making someone assign it again later.
    const [freeUnit] = getAssignableUnitsForStay({
      units,
      roomId: room.id,
      arrivalDate: arrival,
      departureDate: departure,
      occupancies,
    });
    if (!freeUnit) {
      return walkInError("no-assignable-door", formData, arrival);
    }
    assignRoomUnitId = freeUnit.id;
    doorWasAutoPicked = true;
  }

  const insertBase = {
    guest_name: guestName,
    guest_email: guestEmail,
    guest_phone: guestPhone,
    room_id: room.id,
    room_name: room.name,
    arrival_date: arrival,
    departure_date: departure,
    nights,
    estimated_total: estimatedTotal,
    booking_source: bookingSource,
    bed_setup: bedSetup,
    note: "New booking",
    staff_note: staffNote || null,
    status: "confirmed" as const,
    stay_status: resolveStayStatusFromDates(arrival, departure),
    deposit_amount: depositPaid ? estimatedTotal : null,
    deposit_paid_at: paidAt,
    bank_transfer_claimed_at:
      depositPaid && !isOtaPaid && collectedVia === "thai_bank" ? paidAt : null,
    conversation_token:
      guestEmail !== walkInEmailFallback ? randomUUID() : null,
  };

  const supabase = createStaffSupabaseClient();
  let { data, error } = await supabase
    .from("booking_requests")
    .insert({
      ...insertBase,
      payment_collected_via:
        depositPaid && !isOtaPaid ? collectedVia : null,
    })
    .select("id, conversation_token")
    .single();

  if (
    error &&
    /payment_collected_via|schema cache|Could not find/i.test(error.message)
  ) {
    ({ data, error } = await supabase
      .from("booking_requests")
      .insert(insertBase)
      .select("id, conversation_token")
      .single());
  }

  if (error || !data) {
    if (error?.message?.includes("booking_requests_nights_check")) {
      return walkInError("invalid-dates", formData, arrival);
    }
    return walkInError("save-failed", formData, arrival);
  }

  if (assignRoomUnitId) {
    const { error: unitError } = await supabase.rpc("staff_set_booking_room_unit", {
      p_booking_id: data.id,
      p_room_unit_id: assignRoomUnitId,
    });

    if (unitError) {
      let assignFailed = true;
      if (/Could not find the function|schema cache|PGRST202/i.test(unitError.message)) {
        const { error: fallbackError } = await supabase
          .from("booking_requests")
          .update({ room_unit_id: assignRoomUnitId })
          .eq("id", data.id);
        assignFailed = Boolean(fallbackError);
      }

      if (assignFailed && !doorWasAutoPicked) {
        await supabase.from("booking_requests").delete().eq("id", data.id);
        return walkInError("save-failed", formData, arrival);
      }
      // A door we chose losing a race does not invalidate the stay. Keep it and
      // let it surface as "Needs room #" rather than discarding staff's input.
    }
  }

  if (guestEmail !== walkInEmailFallback && !isPastCalendarDate(arrival)) {
    const conversationToken = data.conversation_token;
    // The guest confirmation is a side effect of a saved stay, not a step in it.
    // Sending it after the response keeps the desk from waiting on the mail API
    // while a guest stands at the counter.
    after(async () => {
      const settings = await getPropertySettings();
      const propertyName = settings.propertyName || "Kamala";
      const arrivalLabel = formatBookingEmailDate(arrival);
      const departureLabel = formatBookingEmailDate(departure);
      const chatUrl = conversationToken
        ? getGuestChatUrl(conversationToken)
        : null;
      const body = [
        `Hello ${guestName},`,
        "",
        `Your booking at ${propertyName} is confirmed. We look forward to welcoming you.`,
        "",
        `Room: ${room.name}`,
        `Check-in: ${arrivalLabel}`,
        `Check-out: ${departureLabel}`,
        `Nights: ${nights}`,
        settings.checkInFrom ? `Check-in time: from ${settings.checkInFrom}` : "",
        "",
        "If any of these details look wrong, do not reply to this email — click Open conversation below to message us.",
      ]
        .filter(Boolean)
        .join("\n");

      await sendGuestBookingEmail({
        to: guestEmail,
        subject: `Your booking at ${propertyName} is confirmed`,
        body,
        chatUrl,
      });
    });
  }

  // Calendar board only — avoid extra path revalidates so Save returns faster.
  revalidatePath("/staff/calendar");
  revalidatePath("/staff/reservations");
  // Client router.replace (not redirect()): first Save must leave the day panel
  // and land on the board. Omit booking/room/date/mode so the detail sheet closes.
  return {
    status: "redirect",
    redirectTo: calendarHrefFromFormData(formData, {
      month: arrival.slice(0, 7),
      extras: {
        created: "walk-in",
      },
    }),
    values: walkInValuesFromForm(formData, arrival),
  };
}

export async function createRoomBlock(formData: FormData) {
  await requireStaffCalendarWrite();

  const month = getValue(formData, "month");
  const roomId = getValue(formData, "room-id");
  const startDate = getValue(formData, "start-date");
  const endDate = getValue(formData, "end-date");
  const reason = getValue(formData, "reason");
  const staffNote = getValue(formData, "staff-note");
  const room = await getRoomForBooking(roomId);
  const arrivalDate = parseDate(startDate);
  const departureDate = parseDate(endDate);

  if (!room || !arrivalDate || !departureDate || departureDate <= arrivalDate) {
    redirect(calendarHrefFromFormData(formData, { month }));
  }

  if (isPastCalendarDate(startDate)) {
    redirect(
      calendarHrefFromFormData(formData, {
        month,
        room: roomId,
        date: startDate,
        mode: "block",
        extras: { error: "past-date" },
      }),
    );
  }

  const supabase = createStaffSupabaseClient();
  const { data, error } = await supabase
    .from("room_blocks")
    .insert({
      room_id: room.id,
      start_date: startDate,
      end_date: endDate,
      reason: reason || "Closed",
      staff_note: staffNote || null,
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect(
      calendarHrefFromFormData(formData, {
        month,
        room: roomId,
        date: startDate,
        mode: "block",
        extras: { error: "save-failed" },
      }),
    );
  }

  revalidatePath("/staff/calendar");
  redirect(
    calendarHrefFromFormData(formData, {
      month: startDate.slice(0, 7),
      block: data.id,
      extras: { created: "block" },
    }),
  );
}

export async function updateChannelReservation(
  blockId: string,
  month: string,
  formData: FormData,
) {
  await requireStaffCalendarWrite();

  const monthKey = month || "";
  const fallbackHref = calendarHrefFromFormData(formData, { month: monthKey });

  if (!blockId) {
    redirect(fallbackHref);
  }

  const supabase = createStaffSupabaseClient();
  const { data: block } = await supabase
    .from("room_blocks")
    .select("id, staff_booking_source, room_id, start_date, end_date")
    .eq("id", blockId)
    .maybeSingle();

  if (!block || !isChannelBlockRow(block)) {
    redirect(fallbackHref);
  }

  const blockHref = calendarHrefFromFormData(formData, {
    month: monthKey,
    block: blockId,
  });

  const guestName = getValue(formData, "guest-name");
  const guestPhone = getValue(formData, "guest-phone");
  const guestEmail = getValue(formData, "guest-email").toLowerCase();
  const arrival = getValue(formData, "arrival");
  const departure = getValue(formData, "departure");
  const staffNote = getValue(formData, "staff-note");
  const bookingSourceRaw = getValue(formData, "booking-source");
  const bookingSource = parseBookingSource(bookingSourceRaw);
  if (bookingSourceRaw && !bookingSource) {
    redirect(`${blockHref}&error=invalid-source`);
  }
  const roomUnitIdRaw = getValue(formData, "room-unit-id");
  const roomUnitId = roomUnitIdRaw || null;
  const requestedRoomId = getValue(formData, "room-id");
  const staffRooms = await getStaffRooms();
  const typeChange = resolveRoomTypeChange({
    currentRoomId: block.room_id,
    requestedRoomId,
    rooms: staffRooms.map((room) => ({ id: room.id, name: room.name })),
    formRoomUnitId: roomUnitId,
  });
  if (!typeChange.ok) {
    redirect(`${blockHref}&error=invalid-room-type`);
  }
  const nextRoom = await getRoomForBooking(typeChange.roomId);
  if (!nextRoom) {
    redirect(`${blockHref}&error=invalid-room-type`);
  }
  const effectiveRoomUnitId = typeChange.roomUnitId;

  if (guestName && guestName.length < 2) {
    redirect(`${blockHref}&error=invalid-name`);
  }

  if (guestPhone && !isValidPhone(guestPhone)) {
    redirect(`${blockHref}&error=invalid-phone`);
  }

  if (guestEmail && !emailPattern.test(guestEmail)) {
    redirect(`${blockHref}&error=invalid-email`);
  }

  const arrivalDate = parseDate(arrival);
  const departureDate = parseDate(departure);

  if (!arrivalDate || !departureDate || departureDate <= arrivalDate) {
    redirect(`${blockHref}&error=invalid-dates`);
  }

  const nights = countStayNights(arrival, departure);
  if (nights === null || !isStayLengthAllowed(nights)) {
    redirect(`${blockHref}&error=invalid-dates`);
  }

  // Staff channel edits may keep overlapping stays visible for manual resolution.

  if (effectiveRoomUnitId) {
    const [{ units }, confirmed, channels] = await Promise.all([
      getStaffRoomUnits(),
      getConfirmedBookings(),
      getChannelReservations(),
    ]);
    const unit = getRoomUnitById(units, effectiveRoomUnitId);
    if (!unit || !isUnitEligibleForRoom(unit, typeChange.roomId)) {
      redirect(
        appendCalendarError(
          blockHref,
          "invalid-room-number",
          units.length === 0
            ? "No room numbers loaded from the database."
            : `Door id ${effectiveRoomUnitId.slice(0, 8)}… is not linked to this room type.`,
        ),
      );
    }

    const occupancies = [
      ...confirmed.bookings.map(occupancyFromBooking),
      ...channels.blocks.map(occupancyFromChannelBlock),
    ];
    const conflict = findUnitAssignmentConflict({
      units,
      unitId: effectiveRoomUnitId,
      arrivalDate: arrival,
      departureDate: departure,
      excludeId: blockId,
      occupancies,
    });
    if (conflict) {
      redirect(appendCalendarError(blockHref, "room-number-taken", conflict.error));
    }
  }

  // Prefer RPC so assignment works even when PostgREST's table schema cache is stale.
  const { error: rpcError } = await supabase.rpc("staff_update_channel_reservation", {
    p_block_id: blockId,
    p_guest_name: guestName || null,
    p_guest_email: guestEmail || null,
    p_guest_phone: guestPhone || null,
    p_start_date: arrival,
    p_end_date: departure,
    p_staff_note: staffNote || null,
    p_room_unit_id: effectiveRoomUnitId,
  });

  if (!rpcError) {
    const { error: sourceError } = await supabase
      .from("room_blocks")
      .update({
        staff_booking_source: bookingSource,
        ...(typeChange.roomIdChanged
          ? {
              room_id: typeChange.roomId,
              // Keep the door the RPC just saved (or Unassigned).
              room_unit_id: effectiveRoomUnitId,
            }
          : {}),
      })
      .eq("id", blockId);

    if (sourceError) {
      redirect(appendCalendarError(blockHref, "save-failed", sourceError.message));
    }

    revalidatePath("/staff/calendar");
    revalidatePath("/staff/reservations");
    redirect(
      calendarHrefFromFormData(formData, {
        month: arrival.slice(0, 7),
        extras: { saved: "1" },
      }),
    );
  }

  // RPC missing → fall back to direct update (needs a fresh schema cache).
  if (/Could not find the function|schema cache|PGRST202/i.test(rpcError.message)) {
    const { error: saveError } = await supabase
      .from("room_blocks")
      .update({
        guest_name: guestName || null,
        guest_email: guestEmail || null,
        guest_phone: guestPhone || null,
        start_date: arrival,
        end_date: departure,
        staff_note: staffNote || null,
        staff_booking_source: bookingSource,
        room_id: typeChange.roomId,
        room_unit_id: effectiveRoomUnitId,
      })
      .eq("id", blockId);

    if (!saveError) {
      revalidatePath("/staff/calendar");
      revalidatePath("/staff/reservations");
      redirect(
        calendarHrefFromFormData(formData, {
          month: arrival.slice(0, 7),
          extras: { saved: "1" },
        }),
      );
    }

    const classified = classifyRoomUnitSaveError(saveError.message);
    redirect(
      appendCalendarError(
        blockHref,
        classified.code === "room-unit-cache" ? "room-unit-rpc" : classified.code,
        classified.code === "room-unit-cache"
          ? "Run supabase/schema.sql in the SQL editor (same project as your app), then try again."
          : classified.detail,
      ),
    );
  }

  if (/room_unit_not_found/i.test(rpcError.message)) {
    redirect(
      appendCalendarError(
        blockHref,
        "invalid-room-number",
        "That door number is not in room_units.",
      ),
    );
  }

  if (/channel_block_not_found/i.test(rpcError.message)) {
    redirect(appendCalendarError(blockHref, "save-failed", "Channel reservation not found."));
  }

  redirect(appendCalendarError(blockHref, "save-failed", rpcError.message));
}

export async function removeRoomBlock(blockId: string, month: string, formData: FormData) {
  await requireStaffCalendarWrite();

  if (!blockId) {
    redirect(calendarHrefFromFormData(formData, { month }));
  }

  const supabase = createStaffSupabaseClient();
  await supabase.from("room_blocks").delete().eq("id", blockId);

  revalidatePath("/staff/calendar");
  revalidatePath("/staff/reservations");
  redirect(calendarHrefFromFormData(formData, { month }));
}

export async function bulkUpdateRoomAvailability(formData: FormData) {
  await requireStaffCalendarWrite();

  const month = getValue(formData, "month");
  const roomId = getValue(formData, "room-id");
  const startDate = getValue(formData, "start-date");
  const endDateInclusive = getValue(formData, "end-date");
  const action = getValue(formData, "availability-action");
  const reason = getValue(formData, "reason");
  const staffNote = getValue(formData, "staff-note");
  const room = await getRoomForBooking(roomId);
  const start = parseDate(startDate);
  const endInclusive = parseDate(endDateInclusive);

  const bulkStatusHref = calendarHrefFromFormData(formData, {
    month,
    room: roomId,
    mode: "bulk-status",
  });

  if (
    !room ||
    !start ||
    !endInclusive ||
    endInclusive < start ||
    (action !== "close" && action !== "open")
  ) {
    redirect(`${bulkStatusHref}&error=invalid-dates`);
  }

  if (isPastCalendarDate(startDate)) {
    redirect(`${bulkStatusHref}&error=past-date`);
  }

  const endExclusive = addIsoDays(endDateInclusive, 1);
  const supabase = createStaffSupabaseClient();

  if (action === "close") {
    const { error } = await supabase.from("room_blocks").insert({
      room_id: room.id,
      start_date: startDate,
      end_date: endExclusive,
      reason: reason || "Closed",
      staff_note: staffNote || null,
    });

    if (error) {
      redirect(`${bulkStatusHref}&error=save-failed`);
    }

    revalidatePath("/staff/calendar");
    redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "bulk-status" },
    }),
  );
  }

  const { data: overlappingBlocks, error: loadError } = await supabase
    .from("room_blocks")
    .select("id, start_date, end_date, reason, staff_note, staff_booking_source")
    .eq("room_id", room.id)
    .lt("start_date", endExclusive)
    .gt("end_date", startDate);

  if (loadError) {
    redirect(`${bulkStatusHref}&error=save-failed`);
  }

  for (const block of (overlappingBlocks ?? []).filter(
    (entry) => !isChannelBlockRow(entry),
  )) {
    const { error: deleteError } = await supabase
      .from("room_blocks")
      .delete()
      .eq("id", block.id);

    if (deleteError) {
      redirect(`${bulkStatusHref}&error=save-failed`);
    }

    const remnants: Array<{
      room_id: string;
      start_date: string;
      end_date: string;
      reason: string | null;
      staff_note: string | null;
    }> = [];

    if (block.start_date < startDate) {
      remnants.push({
        room_id: room.id,
        start_date: block.start_date,
        end_date: startDate,
        reason: block.reason,
        staff_note: block.staff_note,
      });
    }

    if (block.end_date > endExclusive) {
      remnants.push({
        room_id: room.id,
        start_date: endExclusive,
        end_date: block.end_date,
        reason: block.reason,
        staff_note: block.staff_note,
      });
    }

    if (remnants.length > 0) {
      const { error: insertError } = await supabase.from("room_blocks").insert(remnants);
      if (insertError) {
        redirect(`${bulkStatusHref}&error=save-failed`);
      }
    }
  }

  revalidatePath("/staff/calendar");
  redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "bulk-status" },
    }),
  );
}

export async function updateRoomDayAllotment(formData: FormData) {
  await requireStaffCalendarWrite();

  const month = getValue(formData, "month");
  const roomId = getValue(formData, "room-id");
  const startDate = getValue(formData, "start-date");
  const endDateInclusive = getValue(formData, "end-date");
  const action = getValue(formData, "allotment-action");
  const roomsToSellRaw = Number.parseInt(getValue(formData, "rooms-to-sell"), 10);
  const room = await getRoomForBooking(roomId);
  const start = parseDate(startDate);
  const endInclusive = parseDate(endDateInclusive);

  const allotmentHref = calendarHrefFromFormData(formData, {
    month,
    room: roomId,
    date: startDate || undefined,
    mode: "allotment",
  });

  if (!room || !start || !endInclusive || endInclusive < start) {
    redirect(`${allotmentHref}&error=invalid-dates`);
  }

  if (isPastCalendarDate(startDate)) {
    redirect(`${allotmentHref}&error=past-date`);
  }

  if (action !== "set" && action !== "reset") {
    redirect(`${allotmentHref}&error=invalid-dates`);
  }

  const days = eachIsoDayInclusive(startDate, endDateInclusive);
  const supabase = createStaffSupabaseClient();

  if (action === "reset") {
    const { error } = await supabase
      .from("room_day_inventory")
      .delete()
      .eq("room_id", room.id)
      .gte("date", startDate)
      .lte("date", endDateInclusive);

    if (error) {
      redirect(`${allotmentHref}&error=save-failed`);
    }

    revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
    revalidatePath("/");
    revalidatePath("/staff/calendar");
    redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "allotment-reset" },
    }),
  );
  }

  if (!Number.isFinite(roomsToSellRaw) || roomsToSellRaw < 0) {
    redirect(`${allotmentHref}&error=invalid-allotment`);
  }

  const roomsToSell = Math.min(roomsToSellRaw, room.availableCount);
  const rows = days.map((date) => ({
    room_id: room.id,
    date,
    rooms_to_sell: roomsToSell,
  }));

  const { error } = await supabase.from("room_day_inventory").upsert(rows, {
    onConflict: "room_id,date",
  });

  if (error) {
    redirect(`${allotmentHref}&error=save-failed`);
  }

  revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
  revalidatePath("/");
  revalidatePath("/staff/calendar");
  redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "allotment" },
    }),
  );
}

export async function updateRoomDayRate(formData: FormData) {
  await requireStaffCalendarWrite();

  const month = getValue(formData, "month");
  const roomId = getValue(formData, "room-id");
  const startDate = getValue(formData, "start-date");
  const endDateInclusive = getValue(formData, "end-date");
  const action = getValue(formData, "rate-action");
  const nightlyRate = parseMoneyAmount(getValue(formData, "nightly-rate"));
  const room = await getRoomForBooking(roomId);
  const start = parseDate(startDate);
  const endInclusive = parseDate(endDateInclusive);

  const rateHref = calendarHrefFromFormData(formData, {
    month,
    room: roomId,
    date: startDate || undefined,
    mode: "rate",
  });

  if (!room || !start || !endInclusive || endInclusive < start) {
    redirect(`${rateHref}&error=invalid-dates`);
  }

  if (isPastCalendarDate(startDate)) {
    redirect(`${rateHref}&error=past-date`);
  }

  if (action !== "set" && action !== "reset") {
    redirect(`${rateHref}&error=invalid-dates`);
  }

  const days = eachIsoDayInclusive(startDate, endDateInclusive);
  const supabase = createStaffSupabaseClient();

  if (action === "reset") {
    const { error } = await supabase
      .from("room_day_rates")
      .delete()
      .eq("room_id", room.id)
      .gte("date", startDate)
      .lte("date", endDateInclusive);

    if (error) {
      redirect(`${rateHref}&error=save-failed`);
    }

    revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
    revalidatePath("/");
    revalidatePath("/staff/calendar");
    redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "rate-reset" },
    }),
  );
  }

  if (nightlyRate === null) {
    redirect(`${rateHref}&error=invalid-rate`);
  }

  const rows = days.map((date) => ({
    room_id: room.id,
    date,
    nightly_rate: nightlyRate,
  }));

  const { error } = await supabase.from("room_day_rates").upsert(rows, {
    onConflict: "room_id,date",
  });

  if (error) {
    redirect(`${rateHref}&error=save-failed`);
  }

  revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
  revalidatePath("/");
  revalidatePath("/staff/calendar");
  redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "rate" },
    }),
  );
}

export async function bulkUpdateRoomDayRate(formData: FormData) {
  await requireStaffCalendarWrite();

  const month = getValue(formData, "month");
  const roomId = getValue(formData, "room-id");
  const startDate = getValue(formData, "start-date");
  const endDateInclusive = getValue(formData, "end-date");
  const action = getValue(formData, "rate-action");
  const nightlyRate = parseMoneyAmount(getValue(formData, "nightly-rate"));
  const start = parseDate(startDate);
  const endInclusive = parseDate(endDateInclusive);

  const rateHref = calendarHrefFromFormData(formData, {
    month,
    room: roomId || undefined,
    date: startDate || undefined,
    mode: "bulk-rate",
  });

  if (!start || !endInclusive || endInclusive < start) {
    redirect(`${rateHref}&error=invalid-dates`);
  }

  if (isPastCalendarDate(startDate)) {
    redirect(`${rateHref}&error=past-date`);
  }

  if (action !== "set" && action !== "reset") {
    redirect(`${rateHref}&error=invalid-dates`);
  }

  const rooms = await getStaffRooms();
  if (rooms.length === 0) {
    redirect(`${rateHref}&error=save-failed`);
  }

  const days = eachIsoDayInclusive(startDate, endDateInclusive);
  const supabase = createStaffSupabaseClient();

  if (action === "reset") {
    const { error } = await supabase
      .from("room_day_rates")
      .delete()
      .gte("date", startDate)
      .lte("date", endDateInclusive);

    if (error) {
      redirect(`${rateHref}&error=save-failed`);
    }

    revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
    revalidatePath("/");
    revalidatePath("/staff/calendar");
    redirect(
      calendarHrefFromFormData(formData, {
        month,
        extras: { saved: "bulk-rate-reset" },
      }),
    );
  }

  if (nightlyRate === null) {
    redirect(`${rateHref}&error=invalid-rate`);
  }

  const rows = rooms.flatMap((room) =>
    days.map((date) => ({
      room_id: room.id,
      date,
      nightly_rate: nightlyRate,
    })),
  );

  const { error } = await supabase.from("room_day_rates").upsert(rows, {
    onConflict: "room_id,date",
  });

  if (error) {
    redirect(`${rateHref}&error=save-failed`);
  }

  revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
  revalidatePath("/");
  revalidatePath("/staff/calendar");
  redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "bulk-rate" },
    }),
  );
}

export async function bulkUpdateRoomDayAllotment(formData: FormData) {
  await requireStaffCalendarWrite();

  const month = getValue(formData, "month");
  const roomId = getValue(formData, "room-id");
  const startDate = getValue(formData, "start-date");
  const endDateInclusive = getValue(formData, "end-date");
  const action = getValue(formData, "allotment-action");
  const roomsToSellRaw = Number.parseInt(getValue(formData, "rooms-to-sell"), 10);
  const start = parseDate(startDate);
  const endInclusive = parseDate(endDateInclusive);

  const allotmentHref = calendarHrefFromFormData(formData, {
    month,
    room: roomId || undefined,
    date: startDate || undefined,
    mode: "bulk-allotment",
  });

  if (!start || !endInclusive || endInclusive < start) {
    redirect(`${allotmentHref}&error=invalid-dates`);
  }

  if (isPastCalendarDate(startDate)) {
    redirect(`${allotmentHref}&error=past-date`);
  }

  if (action !== "set" && action !== "reset") {
    redirect(`${allotmentHref}&error=invalid-dates`);
  }

  const rooms = await getStaffRooms();
  if (rooms.length === 0) {
    redirect(`${allotmentHref}&error=save-failed`);
  }

  const days = eachIsoDayInclusive(startDate, endDateInclusive);
  const supabase = createStaffSupabaseClient();

  if (action === "reset") {
    const { error } = await supabase
      .from("room_day_inventory")
      .delete()
      .gte("date", startDate)
      .lte("date", endDateInclusive);

    if (error) {
      redirect(`${allotmentHref}&error=save-failed`);
    }

    revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
    revalidatePath("/");
    revalidatePath("/staff/calendar");
    redirect(
      calendarHrefFromFormData(formData, {
        month,
        extras: { saved: "bulk-allotment-reset" },
      }),
    );
  }

  if (!Number.isFinite(roomsToSellRaw) || roomsToSellRaw < 0) {
    redirect(`${allotmentHref}&error=invalid-allotment`);
  }

  const rows = rooms.flatMap((room) => {
    const roomsToSell = Math.min(roomsToSellRaw, room.availableCount);
    return days.map((date) => ({
      room_id: room.id,
      date,
      rooms_to_sell: roomsToSell,
    }));
  });

  const { error } = await supabase.from("room_day_inventory").upsert(rows, {
    onConflict: "room_id,date",
  });

  if (error) {
    redirect(`${allotmentHref}&error=save-failed`);
  }

  revalidatePublicCache(PUBLIC_CACHE_TAGS.publicRooms);
  revalidatePath("/");
  revalidatePath("/staff/calendar");
  redirect(
    calendarHrefFromFormData(formData, {
      month,
      extras: { saved: "bulk-allotment" },
    }),
  );
}
