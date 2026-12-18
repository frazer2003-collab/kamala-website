"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  SELECT_ROOM_EVENT,
  SELECT_ROOM_STORAGE_KEY,
  type SelectRoomDetail,
} from "@/components/book-room-link";
import type { PropertyCurrency } from "@/lib/currency";
import type { Locale } from "@/lib/i18n";
import type { RoomPromotionRate } from "@/lib/pricing";
import type { Room } from "@/lib/content";
import type { BankTransferDetails } from "@/lib/bank-transfer";
import { useGuestLocale } from "@/components/guest-locale-provider";
import { t } from "@/lib/i18n";
import { scrollToBookingForm } from "@/lib/scroll-to-booking";

function CheckoutLoading() {
  const locale = useGuestLocale();

  return (
    <div
      className="booking-panel booking-panel--loading booking-panel--loading-checkout"
      id="booking"
      aria-busy="true"
      aria-live="polite"
    >
      <ol className="booking-progress booking-progress--placeholder" aria-hidden="true">
        <li className="booking-progress__step booking-progress__step--current">
          <span className="booking-progress__marker">1</span>
          <span className="booking-progress__label">{t(locale, "progressStay")}</span>
        </li>
        <li className="booking-progress__step">
          <span className="booking-progress__marker">2</span>
          <span className="booking-progress__label">{t(locale, "progressDetails")}</span>
        </li>
        <li className="booking-progress__step">
          <span className="booking-progress__marker">3</span>
          <span className="booking-progress__label">{t(locale, "progressPay")}</span>
        </li>
      </ol>
      <p>{t(locale, "startingCheckout")}</p>
    </div>
  );
}

const BookingRequest = dynamic(
  () =>
    import("@/components/booking-request-lazy").then((module) => module.BookingRequestLazy),
  {
        loading: () => <CheckoutLoading />,
  },
);

type HomeBookingSectionProps = {
  availabilityByRoomId: Record<string, number>;
  bankTransfer: BankTransferDetails;
  currency: PropertyCurrency;
  initialArrival?: string;
  initialDeparture?: string;
  initialLocale?: Locale;
  initialRoomId?: string;
  promotions: RoomPromotionRate[];
  rooms: Room[];
  stripePublishableKey: string | null;
};

function readStoredSelection(): SelectRoomDetail | null {
  try {
    const raw = sessionStorage.getItem(SELECT_ROOM_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const detail = JSON.parse(raw) as SelectRoomDetail;
    return detail.roomId ? detail : null;
  } catch {
    return null;
  }
}

export function HomeBookingSection({
  bankTransfer,
  initialRoomId,
  initialArrival,
  initialDeparture,
  stripePublishableKey,
  ...bookingProps
}: HomeBookingSectionProps) {
  const [selectedRoomId, setSelectedRoomId] = useState(initialRoomId);
  const [selectedArrival, setSelectedArrival] = useState(initialArrival);
  const [selectedDeparture, setSelectedDeparture] = useState(initialDeparture);

  useEffect(() => {
    if (initialRoomId) {
      if (window.location.hash === "#booking") {
        scrollToBookingForm();
      }
      return;
    }

    const stored = readStoredSelection();
    if (stored) {
      setSelectedRoomId(stored.roomId);
      setSelectedArrival(stored.arrival);
      setSelectedDeparture(stored.departure);
      if (window.location.hash === "#booking") {
        scrollToBookingForm();
      }
    }

    function handleSelect(event: Event) {
      const detail = (event as CustomEvent<SelectRoomDetail>).detail;
      if (!detail?.roomId) {
        return;
      }

      setSelectedRoomId(detail.roomId);
      setSelectedArrival(detail.arrival);
      setSelectedDeparture(detail.departure);
      scrollToBookingForm();
    }

    window.addEventListener(SELECT_ROOM_EVENT, handleSelect);
    return () => window.removeEventListener(SELECT_ROOM_EVENT, handleSelect);
  }, [initialRoomId]);

  if (!selectedRoomId) {
    return null;
  }

  return (
    <BookingRequest
      {...bookingProps}
      bankTransfer={bankTransfer}
      initialArrival={selectedArrival ?? initialArrival}
      initialDeparture={selectedDeparture ?? initialDeparture}
      initialRoomId={selectedRoomId}
      stripePublishableKey={stripePublishableKey}
    />
  );
}
