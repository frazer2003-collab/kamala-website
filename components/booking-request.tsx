"use client";

import dynamic from "next/dynamic";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import {
  cancelPendingBooking,
  createBookingRequest,
  getBookingQuote,
  type BookingActionState,
  type BookingFormValues,
} from "@/app/actions";
import type { BookingQuoteResult } from "@/lib/booking-quote";
import { BookingProgress } from "@/components/booking-progress";
import {
  SELECT_ROOM_EVENT,
  SELECT_ROOM_STORAGE_KEY,
  type SelectRoomDetail,
} from "@/components/book-room-link";
import type { Room } from "@/lib/content";
import { formatMoney, type PropertyCurrency } from "@/lib/currency";
import { guestRoomDisplay } from "@/lib/guest-room-copy";
import { guestCopyReplace, localizeGuestVisibleMessage } from "@/lib/guest-site-copy";
import {
  FOUND_VIA_DETAIL_MAX,
  FOUND_VIA_OPTIONS,
  foundViaDetailPrompt,
} from "@/lib/found-via";
import { isLocale, t, tReplace, type Locale } from "@/lib/i18n";
import {
  calculateStayQuote,
  getPromotionNoteForStay,
  getStayPercentOff,
  type RoomPromotionRate,
} from "@/lib/pricing";
import { getRoomAvailabilityLabel, isRoomBookable } from "@/lib/room-availability";
import { getBookingPaymentReturnUrl } from "@/lib/booking-payment-url";
import type { BankTransferDetails } from "@/lib/bank-transfer";
import {
  BED_SETUP_REQUIRED_ERROR,
  defaultBedSetupForRoom,
  roomOffersBedSetupChoice,
} from "@/lib/bed-setup";
import { normalizeDiscountCodeInput } from "@/lib/discount-codes";
import "@/app/booking-promo-code.css";

const BookingPaymentElement = dynamic(
  () =>
    import("@/components/booking-payment-element").then(
      (module) => module.BookingPaymentElement,
    ),
  {
    ssr: false,
    loading: () => (
      <p className="booking-summary__hint" aria-live="polite">
        Loading payment…
      </p>
    ),
  },
);

function formatStayDate(value: string, locale: Locale) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

const initialState: BookingActionState = {
  status: "idle",
  message: "",
};

function QuoteAmount({
  amount,
  currency,
  className = "",
  as: Tag = "span",
}: {
  amount: number;
  currency: PropertyCurrency;
  className?: string;
  as?: "span" | "strong";
}) {
  return (
    <Tag key={amount} className={`quote-amount ${className}`.trim()}>
      {formatMoney(amount, currency)}
    </Tag>
  );
}

function SubmitButton({
  disabled,
  deposit,
  currency,
  locale,
  paymentStep,
}: {
  disabled: boolean;
  deposit: number;
  currency: PropertyCurrency;
  locale: Locale;
  paymentStep: boolean;
}) {
  const { pending } = useFormStatus();
  const label = pending
    ? t(locale, "startingCheckout")
    : paymentStep
      ? `${t(locale, "payDeposit")} (${formatMoney(deposit, currency)})`
      : t(locale, "continueToPayment");

  return (
    <button className="button button--primary" type="submit" disabled={pending || disabled}>
      {label}
    </button>
  );
}

function getRoomAvailableCount(room: Room, availabilityByRoomId?: Record<string, number>) {
  if (availabilityByRoomId && room.id in availabilityByRoomId) {
    return availabilityByRoomId[room.id];
  }

  return room.availableCount;
}

function getDefaultRoomId(rooms: Room[], availabilityByRoomId?: Record<string, number>) {
  return (
    rooms.find((room) => isRoomBookable(getRoomAvailableCount(room, availabilityByRoomId)))?.id ??
    rooms[0].id
  );
}

function getInitialRoomId(
  rooms: Room[],
  preferredRoomId: string | undefined,
  availabilityByRoomId?: Record<string, number>,
) {
  if (
    preferredRoomId &&
    rooms.some(
      (room) =>
        room.id === preferredRoomId &&
        isRoomBookable(getRoomAvailableCount(room, availabilityByRoomId)),
    )
  ) {
    return preferredRoomId;
  }

  return getDefaultRoomId(rooms, availabilityByRoomId);
}

function emptyFormFields(
  roomId: string,
  arrival = "",
  departure = "",
): BookingFormValues {
  return {
    guestName: "",
    guestEmail: "",
    guestPhone: "",
    roomId,
    arrival,
    departure,
    note: "",
    bedSetup: defaultBedSetupForRoom(roomId),
  };
}

function emptyDisplayQuote(baseRate: number): BookingQuoteResult {
  return {
    nights: 0,
    total: 0,
    baseTotal: 0,
    promoNights: 0,
    hasPromotion: false,
    baseNightlyRate: baseRate,
    effectiveNightlyRate: null,
    promoPercentOff: null,
    promoNote: null,
    discountCodeApplied: false,
    discountCodeError: null,
    discountCodeId: null,
    discountCodeText: null,
  };
}

function hasValidStayDates(arrival: string, departure: string) {
  return Boolean(arrival && departure && departure > arrival);
}

export function BookingRequest({
  rooms,
  promotions,
  bankTransfer,
  initialRoomId,
  initialArrival,
  initialDeparture,
  availabilityByRoomId,
  currency,
  initialLocale = "en",
  stripePublishableKey,
}: {
  rooms: Room[];
  promotions: RoomPromotionRate[];
  bankTransfer: BankTransferDetails;
  initialRoomId?: string;
  initialArrival?: string;
  initialDeparture?: string;
  availabilityByRoomId?: Record<string, number>;
  currency: PropertyCurrency;
  initialLocale?: Locale;
  stripePublishableKey: string | null;
}) {
  const initialRoom = getInitialRoomId(rooms, initialRoomId, availabilityByRoomId);
  const [locale, setLocale] = useState<Locale>(
    isLocale(initialLocale) ? initialLocale : "en",
  );

  useEffect(() => {
    if (isLocale(initialLocale)) {
      setLocale(initialLocale);
    }
  }, [initialLocale]);
  const [fields, setFields] = useState<BookingFormValues>(() =>
    emptyFormFields(initialRoom, initialArrival ?? "", initialDeparture ?? ""),
  );
  const foundViaDetail = foundViaDetailPrompt(fields.foundVia);
  const [state, formAction] = useActionState(createBookingRequest, initialState);
  const [paymentStep, setPaymentStep] = useState<{
    bookingId: string;
    conversationToken: string;
    clientSecret: string | null;
    stayTotal: number;
    cardTotalDue: number;
  } | null>(null);
  const [isCancelingPayment, startCancelPayment] = useTransition();

  useEffect(() => {
    if (state.status === "payment_ready" && state.payment) {
      setPaymentStep(state.payment);
      return;
    }

    if (state.status === "error") {
      setPaymentStep(null);
    }
  }, [state.payment, state.status]);

  useEffect(() => {
    if (state.values) {
      setFields(state.values);
    }
  }, [state.values]);

  useEffect(() => {
    function applyRoomSelection(detail: SelectRoomDetail) {
      const room = rooms.find((entry) => entry.id === detail.roomId);
      if (room && isRoomBookable(getRoomAvailableCount(room, availabilityByRoomId))) {
        setFields((current) => ({
          ...current,
          roomId: detail.roomId,
          bedSetup: defaultBedSetupForRoom(detail.roomId),
          arrival: detail.arrival ?? current.arrival,
          departure: detail.departure ?? current.departure,
        }));
      }
    }

    function handleSelectRoom(event: Event) {
      applyRoomSelection((event as CustomEvent<SelectRoomDetail>).detail);
    }

    try {
      const stored = sessionStorage.getItem(SELECT_ROOM_STORAGE_KEY);
      if (stored) {
        sessionStorage.removeItem(SELECT_ROOM_STORAGE_KEY);
        applyRoomSelection(JSON.parse(stored) as SelectRoomDetail);
      }
    } catch {
      // Ignore storage errors.
    }

    window.addEventListener(SELECT_ROOM_EVENT, handleSelectRoom);
    return () => window.removeEventListener(SELECT_ROOM_EVENT, handleSelectRoom);
  }, [availabilityByRoomId, rooms]);

  useEffect(() => {
    const selected = rooms.find((room) => room.id === fields.roomId);
    if (
      selected &&
      !isRoomBookable(getRoomAvailableCount(selected, availabilityByRoomId))
    ) {
      setFields((current) => {
        const nextRoomId = getDefaultRoomId(rooms, availabilityByRoomId);
        return {
          ...current,
          roomId: nextRoomId,
          bedSetup: defaultBedSetupForRoom(nextRoomId),
        };
      });
    }
  }, [availabilityByRoomId, fields.roomId, rooms]);

  useEffect(() => {
    setFields((current) => {
      const nextBedSetup = defaultBedSetupForRoom(current.roomId);
      if (!roomOffersBedSetupChoice(current.roomId)) {
        return current.bedSetup === "" ? current : { ...current, bedSetup: "" };
      }
      if (current.bedSetup === "double" || current.bedSetup === "twin") {
        return current;
      }
      return { ...current, bedSetup: nextBedSetup };
    });
  }, [fields.roomId]);

  const selectedRoom = useMemo(
    () => rooms.find((room) => room.id === fields.roomId) ?? rooms[0],
    [fields.roomId, rooms],
  );
  const roomIsFull = !isRoomBookable(
    getRoomAvailableCount(selectedRoom, availabilityByRoomId),
  );
  const bookableRooms = useMemo(
    () =>
      rooms.filter((room) =>
        isRoomBookable(getRoomAvailableCount(room, availabilityByRoomId)),
      ),
    [availabilityByRoomId, rooms],
  );

  const [serverQuote, setServerQuote] = useState<BookingQuoteResult | null>(null);
  const [quotePending, setQuotePending] = useState(false);
  const [quoteFailed, setQuoteFailed] = useState(false);
  const [discountCodeDraft, setDiscountCodeDraft] = useState("");
  const [appliedDiscountCode, setAppliedDiscountCode] = useState("");
  const [discountCodeNotice, setDiscountCodeNotice] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const updateOnline = () => setIsOnline(navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  useEffect(() => {
    if (!hasValidStayDates(fields.arrival, fields.departure)) {
      setServerQuote(null);
      setQuotePending(false);
      setQuoteFailed(false);
      return;
    }

    let cancelled = false;
    setQuotePending(true);
    setQuoteFailed(false);

    void getBookingQuote(
      selectedRoom.id,
      fields.arrival,
      fields.departure,
      appliedDiscountCode || undefined,
    )
      .then((quote) => {
        if (!cancelled) {
          setServerQuote(quote);
          setQuotePending(false);
          setQuoteFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerQuote(null);
          setQuotePending(false);
          setQuoteFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [appliedDiscountCode, fields.arrival, fields.departure, selectedRoom.id]);

  const stayFingerprintRef = useRef(
    `${fields.roomId}|${fields.arrival}|${fields.departure}`,
  );

  useEffect(() => {
    const next = `${fields.roomId}|${fields.arrival}|${fields.departure}`;
    if (next === stayFingerprintRef.current) {
      return;
    }
    stayFingerprintRef.current = next;
    setAppliedDiscountCode("");
    setDiscountCodeDraft("");
    setDiscountCodeNotice(t(locale, "promoCodeCleared"));
  }, [fields.arrival, fields.departure, fields.roomId, locale]);

  const clientQuote = useMemo(() => {
    if (!hasValidStayDates(fields.arrival, fields.departure)) {
      return emptyDisplayQuote(selectedRoom.rate);
    }

    const calculated = calculateStayQuote({
      roomId: selectedRoom.id,
      baseRate: selectedRoom.rate,
      arrival: fields.arrival,
      departure: fields.departure,
      promotions,
    });

    return {
      ...calculated,
      baseNightlyRate: selectedRoom.rate,
      effectiveNightlyRate:
        calculated.nights > 0 ? Math.round(calculated.total / calculated.nights) : null,
      promoPercentOff: calculated.hasPromotion ? getStayPercentOff(calculated) : null,
      promoNote: calculated.hasPromotion
        ? getPromotionNoteForStay(
            selectedRoom.id,
            fields.arrival,
            fields.departure,
            promotions,
          )
        : null,
      discountCodeApplied: false,
      discountCodeError: null,
      discountCodeId: null,
      discountCodeText: null,
    };
  }, [fields.arrival, fields.departure, promotions, selectedRoom.id, selectedRoom.rate]);

  const displayQuote =
    hasValidStayDates(fields.arrival, fields.departure) && serverQuote && serverQuote.nights > 0
      ? serverQuote
      : hasValidStayDates(fields.arrival, fields.departure)
        ? clientQuote
        : emptyDisplayQuote(selectedRoom.rate);
  const nights = displayQuote.nights > 0 ? displayQuote.nights : 1;
  const estimate = displayQuote.nights > 0 ? displayQuote.total : selectedRoom.rate;
  const deposit = Math.max(1, Math.round(estimate));
  const showPromoPricing =
    displayQuote.hasPromotion && displayQuote.baseTotal > displayQuote.total;
  const promoCodeBlockingSubmit =
    Boolean(appliedDiscountCode) &&
    (quotePending || Boolean(displayQuote.discountCodeError));
  const hasDates = hasValidStayDates(fields.arrival, fields.departure);
  const paymentReturnUrl = paymentStep
    ? getBookingPaymentReturnUrl(paymentStep.bookingId, locale)
    : "";
  const showSeparateDueLine = hasDates && deposit !== estimate;
  const progressStep: 1 | 2 | 3 = paymentStep ? 3 : hasDates ? 2 : 1;
  const nightlyRate =
    displayQuote.effectiveNightlyRate ?? selectedRoom.rate;
  const promoSavings = showPromoPricing
    ? displayQuote.baseTotal - displayQuote.total
    : 0;
  const promoPercent = displayQuote.promoPercentOff ?? getStayPercentOff(displayQuote);
  const promoLineTitle = !promoPercent
    ? t(locale, "promoSavings")
    : displayQuote.discountCodeApplied && displayQuote.discountCodeText
      ? tReplace(locale, "promoCodeDiscountLine", {
          code: displayQuote.discountCodeText,
          percent: String(promoPercent),
        })
      : tReplace(locale, "roomDiscountLine", { percent: String(promoPercent) });

  function handleCancelPayment() {
    if (!paymentStep) {
      return;
    }

    const bookingId = paymentStep.bookingId;
    const conversationToken = paymentStep.conversationToken;
    startCancelPayment(async () => {
      await cancelPendingBooking(bookingId, conversationToken);
      setPaymentStep(null);
    });
  }

  return (
    <section
      className={`booking-panel${paymentStep ? " booking-panel--payment" : ""}`}
      aria-labelledby="booking-title"
      id="booking"
    >
      <div className="booking-panel__intro">
        <BookingProgress locale={locale} step={progressStep} />
        <h2 id="booking-title">
          {paymentStep
            ? t(locale, "completeReservation")
            : t(locale, "requestStayTitle")}
        </h2>
        <p>
          {paymentStep
            ? t(locale, "bookingIntroPayment")
            : t(locale, "bookingIntro")}
        </p>
      </div>

      <div className="booking-panel__main">
      {!isOnline ? (
        <p className="form-message form-message--error" role="alert">
          {t(locale, "offlineBanner")}
        </p>
      ) : null}
      <form className="booking-form" action={formAction}>
        <fieldset className="booking-form__fields" disabled={Boolean(paymentStep)}>
        <div className="field-pair">
          <label htmlFor="guest-name">{t(locale, "guestName")}</label>
          <input
            id="guest-name"
            name="guest-name"
            type="text"
            autoComplete="name"
            value={fields.guestName}
            onChange={(event) =>
              setFields((current) => ({ ...current, guestName: event.target.value }))
            }
            aria-describedby={
              state.fieldErrors?.["guest-name"] ? "guest-name-error" : undefined
            }
            aria-invalid={Boolean(state.fieldErrors?.["guest-name"]) || undefined}
            required
          />
          {state.fieldErrors?.["guest-name"] ? (
            <span className="field-error" id="guest-name-error">
              {localizeGuestVisibleMessage(state.fieldErrors["guest-name"], locale)}
            </span>
          ) : null}
        </div>
        <div className="field-pair">
          <label htmlFor="guest-email">
            {t(locale, "guestEmail")}{" "}
            <span className="field-required">{t(locale, "required")}</span>
          </label>
          <input
            id="guest-email"
            name="guest-email"
            type="email"
            autoComplete="email"
            value={fields.guestEmail}
            onChange={(event) =>
              setFields((current) => ({ ...current, guestEmail: event.target.value }))
            }
            aria-describedby={
              state.fieldErrors?.["guest-email"] ? "guest-email-error" : undefined
            }
            aria-invalid={Boolean(state.fieldErrors?.["guest-email"]) || undefined}
            required
          />
          {state.fieldErrors?.["guest-email"] ? (
            <span className="field-error" id="guest-email-error">
              {localizeGuestVisibleMessage(state.fieldErrors["guest-email"], locale)}
            </span>
          ) : null}
        </div>
        <div className="field-pair">
          <label htmlFor="guest-phone">
            {t(locale, "guestPhone")}{" "}
            <span className="field-required">{t(locale, "required")}</span>
          </label>
          <input
            id="guest-phone"
            name="guest-phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            value={fields.guestPhone}
            onChange={(event) =>
              setFields((current) => ({ ...current, guestPhone: event.target.value }))
            }
            aria-describedby={
              state.fieldErrors?.["guest-phone"] ? "guest-phone-error" : undefined
            }
            aria-invalid={Boolean(state.fieldErrors?.["guest-phone"]) || undefined}
            placeholder={t(locale, "phonePlaceholder")}
            required
          />
          {state.fieldErrors?.["guest-phone"] ? (
            <span className="field-error" id="guest-phone-error">
              {localizeGuestVisibleMessage(state.fieldErrors["guest-phone"], locale)}
            </span>
          ) : null}
        </div>
        <div className="field-pair">
          <label htmlFor="arrival">{t(locale, "arrival")}</label>
          <input
            id="arrival"
            type="text"
            value={fields.arrival ? formatStayDate(fields.arrival, locale) : ""}
            readOnly
            aria-readonly="true"
            aria-describedby={state.fieldErrors?.arrival ? "arrival-error" : undefined}
            required
          />
          <input type="hidden" name="arrival" value={fields.arrival} />
          {state.fieldErrors?.arrival ? (
            <span className="field-error" id="arrival-error">
              {localizeGuestVisibleMessage(state.fieldErrors.arrival, locale)}
            </span>
          ) : null}
        </div>
        <div className="field-pair">
          <label htmlFor="departure">{t(locale, "departure")}</label>
          <input
            id="departure"
            type="text"
            value={fields.departure ? formatStayDate(fields.departure, locale) : ""}
            readOnly
            aria-readonly="true"
            aria-describedby={
              state.fieldErrors?.departure ? "departure-error" : undefined
            }
            required
          />
          <input type="hidden" name="departure" value={fields.departure} />
          {state.fieldErrors?.departure ? (
            <span className="field-error" id="departure-error">
              {localizeGuestVisibleMessage(state.fieldErrors.departure, locale)}
            </span>
          ) : null}
        </div>
        <div className="field-pair">
          <label htmlFor="room">{t(locale, "room")}</label>
          <select
            id="room"
            name="room"
            value={fields.roomId}
            onChange={(event) => {
              const nextRoomId = event.target.value;
              setFields((current) => ({
                ...current,
                roomId: nextRoomId,
                bedSetup: defaultBedSetupForRoom(nextRoomId),
              }));
            }}
            aria-describedby={state.fieldErrors?.room ? "room-error" : undefined}
          >
            {rooms.map((room) => {
              const availableCount = getRoomAvailableCount(room, availabilityByRoomId);
              const isSelected = room.id === fields.roomId;
              const roomName = guestRoomDisplay(room, locale).name;
              const roomLabel =
                isSelected && showPromoPricing && displayQuote.effectiveNightlyRate
                  ? `${roomName} · ${formatMoney(displayQuote.effectiveNightlyRate, currency)}${tReplace(locale, "promoPerNight", { price: formatMoney(room.rate, currency) })}`
                  : `${roomName} · ${formatMoney(room.rate, currency)}${t(locale, "perNight")}`;

              return (
              <option
                key={room.id}
                disabled={!isRoomBookable(availableCount)}
                value={room.id}
              >
                {roomLabel}
                {!isRoomBookable(availableCount) ? t(locale, "roomFullSuffix") : ""}
              </option>
              );
            })}
          </select>
          {state.fieldErrors?.room ? (
            <span className="field-error" id="room-error">
              {localizeGuestVisibleMessage(state.fieldErrors.room, locale)}
            </span>
          ) : roomIsFull ? (
            <span className="field-error" id="room-full-error">
              {t(locale, "roomFull")}
            </span>
          ) : !roomOffersBedSetupChoice(fields.roomId) ? (
            <span className="field-help" id="bed-setup-fixed">
              {t(locale, "bedsFixedHelp")}
            </span>
          ) : null}
        </div>
        {roomOffersBedSetupChoice(fields.roomId) ? (
          <div className="field-pair">
            <label htmlFor="bed-setup">{t(locale, "beds")}</label>
            <select
              id="bed-setup"
              name="bed-setup"
              value={fields.bedSetup}
              onChange={(event) =>
                setFields((current) => ({
                  ...current,
                  bedSetup: event.target.value,
                }))
              }
              aria-describedby={
                state.fieldErrors?.["bed-setup"]
                  ? "bed-setup-error"
                  : "bed-setup-help"
              }
              aria-invalid={Boolean(state.fieldErrors?.["bed-setup"]) || undefined}
              required
            >
              <option disabled value="">
                {t(locale, "bedsChoose")}
              </option>
              <option value="double">{t(locale, "bedDouble")}</option>
              <option value="twin">{t(locale, "bedTwin")}</option>
            </select>
            {state.fieldErrors?.["bed-setup"] ? (
              <span className="field-error" id="bed-setup-error">
                {state.fieldErrors["bed-setup"] === BED_SETUP_REQUIRED_ERROR
                  ? t(locale, "bedsRequired")
                  : localizeGuestVisibleMessage(state.fieldErrors["bed-setup"], locale)}
              </span>
            ) : (
              <span className="field-help" id="bed-setup-help">
                {t(locale, "bedsHelp")}
              </span>
            )}
          </div>
        ) : null}
        <div className="field-pair">
          <label htmlFor="nights">{t(locale, "nights")}</label>
          <input
            id="nights"
            inputMode="numeric"
            type="number"
            value={nights}
            readOnly
            aria-label={t(locale, "nightsAria")}
          />
        </div>
        <div className="field-pair field-pair--wide">
          <label htmlFor="guest-note">{t(locale, "guestNote")}</label>
          <textarea
            id="guest-note"
            name="guest-note"
            rows={4}
            value={fields.note}
            onChange={(event) =>
              setFields((current) => ({ ...current, note: event.target.value }))
            }
            placeholder={t(locale, "notePlaceholder")}
          />
        </div>
        <div className="field-pair field-pair--wide">
          <label htmlFor="found-via">{t(locale, "foundViaLabel")}</label>
          <select
            id="found-via"
            name="found-via"
            value={fields.foundVia ?? ""}
            onChange={(event) =>
              setFields((current) => ({ ...current, foundVia: event.target.value }))
            }
          >
            <option value="">{t(locale, "foundViaChoose")}</option>
            {FOUND_VIA_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label[locale]}
              </option>
            ))}
          </select>
        </div>
        {foundViaDetail ? (
          <div className="field-pair field-pair--wide">
            <label htmlFor="found-via-detail">
              {t(
                locale,
                foundViaDetail === "ai"
                  ? "foundViaDetailAi"
                  : foundViaDetail === "search"
                    ? "foundViaDetailSearch"
                    : "foundViaDetailOther",
              )}
            </label>
            <input
              id="found-via-detail"
              maxLength={FOUND_VIA_DETAIL_MAX}
              name="found-via-detail"
              type="text"
              value={fields.foundViaDetail ?? ""}
              onChange={(event) =>
                setFields((current) => ({ ...current, foundViaDetail: event.target.value }))
              }
              placeholder={
                foundViaDetail === "ai"
                  ? t(locale, "foundViaDetailPlaceholderAi")
                  : foundViaDetail === "search"
                    ? t(locale, "foundViaDetailPlaceholderSearch")
                    : undefined
              }
            />
          </div>
        ) : null}

        <div className="booking-summary booking-summary--receipt" aria-live="polite">
          {quotePending && hasDates ? (
            <p className="booking-summary__quote-status">{t(locale, "confirmingQuote")}</p>
          ) : null}
          {quoteFailed && hasDates && !quotePending ? (
            <p className="form-message form-message--error" role="status">
              {t(locale, "quoteUnavailable")}
            </p>
          ) : null}
          {hasDates ? (
            <>
              <div className="booking-promo-code">
                <div className="booking-promo-code__row">
                  <div className="field-pair">
                    <label htmlFor="discount-code">{t(locale, "promoCodeLabel")}</label>
                    <input
                      autoComplete="off"
                      id="discount-code"
                      name="discount-code-display"
                      onChange={(event) => {
                        setDiscountCodeDraft(event.target.value);
                        setDiscountCodeNotice(null);
                      }}
                      placeholder="WELCOME10"
                      spellCheck={false}
                      type="text"
                      value={discountCodeDraft}
                    />
                  </div>
                  <div className="booking-promo-code__actions">
                    <button
                      className="button button--secondary"
                      disabled={!discountCodeDraft.trim() || quotePending}
                      onClick={() => {
                        const next = normalizeDiscountCodeInput(discountCodeDraft);
                        setAppliedDiscountCode(next);
                        setDiscountCodeDraft(next);
                        setDiscountCodeNotice(null);
                      }}
                      type="button"
                    >
                      {t(locale, "promoCodeApply")}
                    </button>
                    {appliedDiscountCode ? (
                      <button
                        className="button button--quiet"
                        onClick={() => {
                          setAppliedDiscountCode("");
                          setDiscountCodeDraft("");
                          setDiscountCodeNotice(null);
                        }}
                        type="button"
                      >
                        {t(locale, "promoCodeRemove")}
                      </button>
                    ) : null}
                  </div>
                </div>
                {displayQuote.discountCodeError ? (
                  <p className="form-message form-message--error" role="alert">
                    {localizeGuestVisibleMessage(displayQuote.discountCodeError, locale)}
                  </p>
                ) : null}
                {appliedDiscountCode && displayQuote.discountCodeApplied ? (
                  <p
                    className="booking-promo-code__status booking-promo-code__status--success"
                    role="status"
                  >
                    {t(locale, "promoCodeApplied")}
                  </p>
                ) : null}
                {discountCodeNotice ? (
                  <p className="booking-promo-code__status" role="status">
                    {discountCodeNotice}
                  </p>
                ) : null}
              </div>
              <input name="discount-code" type="hidden" value={appliedDiscountCode} />
              <div className="booking-receipt__lines">
                <div className="booking-receipt__line">
                  <span>
                    {nights} {t(locale, "nightsLine")}{" "}
                    {formatMoney(nightlyRate, currency)}
                    {t(locale, "perNight")}
                  </span>
                  <QuoteAmount
                    amount={showPromoPricing ? displayQuote.baseTotal : estimate}
                    className="booking-receipt__value"
                    currency={currency}
                  />
                </div>
                {showPromoPricing ? (
                  <div className="booking-receipt__line booking-receipt__line--promo">
                    <span className="booking-receipt__promo-text">
                      <span>{promoLineTitle}</span>
                      {displayQuote.promoNote ? (
                        <span className="booking-receipt__promo-note">
                          {displayQuote.promoNote}
                        </span>
                      ) : null}
                    </span>
                    <QuoteAmount
                      amount={-promoSavings}
                      className="booking-receipt__value booking-receipt__value--promo"
                      currency={currency}
                    />
                  </div>
                ) : null}
              </div>
              <div className="booking-receipt__divider" aria-hidden="true" />
              {showSeparateDueLine ? (
                <div className="booking-receipt__line booking-receipt__line--total">
                  <span className="booking-summary__label">
                    {t(locale, "estimatedTotal")}
                  </span>
                  <QuoteAmount
                    amount={estimate}
                    as="strong"
                    className="booking-receipt__total"
                    currency={currency}
                  />
                </div>
              ) : null}
              <div className="booking-receipt__line booking-receipt__line--deposit">
                <span className="booking-summary__label">{t(locale, "depositDue")}</span>
                <QuoteAmount
                  amount={deposit}
                  as="strong"
                  className="booking-receipt__deposit"
                  currency={currency}
                />
              </div>
            </>
          ) : (
            <p className="booking-summary__hint">{t(locale, "quoteHint")}</p>
          )}
          <p className="booking-receipt__meta">
            {hasDates
              ? `${t(locale, "staySummaryDates")}: ${formatStayDate(fields.arrival, locale)} – ${formatStayDate(fields.departure, locale)}. `
              : null}
            {fields.guestName.trim()
              ? `${fields.guestName.trim()}. `
              : null}
            {guestRoomDisplay(selectedRoom, locale).name} · {guestRoomDisplay(selectedRoom, locale).sleeps} ·{" "}
            {getRoomAvailabilityLabel(
              getRoomAvailableCount(selectedRoom, availabilityByRoomId),
              locale,
            )}
            {roomOffersBedSetupChoice(fields.roomId) &&
            (fields.bedSetup === "double" || fields.bedSetup === "twin")
              ? ` · ${t(locale, "bedReceiptLabel")}: ${
                  fields.bedSetup === "twin"
                    ? t(locale, "bedTwin")
                    : t(locale, "bedDouble")
                }`
              : null}
            .
            {showPromoPricing
              ? ` ${guestCopyReplace(locale, "promoNightsLine", {
                  promoNights: String(displayQuote.promoNights),
                  nights: String(nights),
                  plural: nights === 1 ? "" : "s",
                })}`
              : hasDates
                ? ""
                : ` ${guestCopyReplace(locale, "standardRateLine", {
                    price: formatMoney(selectedRoom.rate, currency),
                  })}`}
          </p>
        </div>
        </fieldset>

        {bookableRooms.length === 0 ? (
          <p className="form-message form-message--error" role="alert">
            {t(locale, "allRoomsFull")}
          </p>
        ) : null}

        {state.status === "error" ? (
          <p className="form-message form-message--error" role="alert">
            {state.message ? localizeGuestVisibleMessage(state.message, locale) : state.message}
          </p>
        ) : null}

        {!paymentStep ? (
          <SubmitButton
            currency={currency}
            deposit={deposit}
            disabled={
              roomIsFull || bookableRooms.length === 0 || promoCodeBlockingSubmit
            }
            locale={locale}
            paymentStep={false}
          />
        ) : null}

        {isCancelingPayment ? (
          <p className="booking-summary__hint" aria-live="polite">
            {t(locale, "startingCheckout")}
          </p>
        ) : null}
      </form>

      {paymentStep ? (
        <BookingPaymentElement
          bankTransfer={bankTransfer}
          bookingId={paymentStep.bookingId}
          cardTotalDue={paymentStep.cardTotalDue}
          clientSecret={paymentStep.clientSecret}
          conversationToken={paymentStep.conversationToken}
          currency={currency}
          locale={locale}
          onCancel={handleCancelPayment}
          publishableKey={stripePublishableKey}
          returnUrl={paymentReturnUrl}
          stayTotal={paymentStep.stayTotal ?? deposit}
        />
      ) : null}
      </div>
    </section>
  );
}
