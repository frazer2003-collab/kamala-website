"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import type { BookingQuoteResult } from "@/lib/booking-quote";
import { BookRoomLink } from "@/components/book-room-link";
import { useGuestLocale } from "@/components/guest-locale-provider";
import { PhotoCarousel } from "@/components/photo-carousel";
import { RoomAmenitiesList } from "@/components/room-amenities-list";
import { RoomSummaryList } from "@/components/room-summary-list";
import type { Room } from "@/lib/content";
import { formatMoneySuffix, type PropertyCurrency } from "@/lib/currency";
import { getPropertyTodayIso } from "@/lib/calendar";
import {
  applyPercentOff,
  getActivePromotionForRoom,
  type RoomPromotionRate,
} from "@/lib/pricing";
import {
  formatRoomTypeAvailabilityCount,
  getRoomAvailabilityLabel,
  isRoomBookable,
} from "@/lib/room-availability";
import { guestRoomDisplay } from "@/lib/guest-room-copy";
import { guestCopy, guestCopyReplace } from "@/lib/guest-site-copy";
import { formatStayDateRange } from "@/lib/stay-dates";

type RoomDetailDialogProps = {
  room: Room | null;
  rooms?: Room[];
  currency: PropertyCurrency;
  availableCount: number;
  promotions?: RoomPromotionRate[];
  stayQuote?: BookingQuoteResult;
  stayDates?: { arrival: string; departure: string };
  onClose: () => void;
  onSelectRoom?: (roomId: string) => void;
};

function getRoomPhotos(room: Room) {
  const photos = [room.imageUrl, ...room.galleryUrls].filter(
    (url): url is string => Boolean(url),
  );

  return [...new Set(photos)];
}

function focusRoomTrigger(roomId: string | null) {
  if (!roomId || typeof document === "undefined") {
    return;
  }

  const trigger = document.querySelector<HTMLElement>(
    `[data-room-trigger="${roomId}"]`,
  );
  trigger?.focus();
}

export function RoomDetailDialog({
  room,
  rooms = [],
  currency,
  availableCount,
  promotions = [],
  stayQuote,
  stayDates,
  onClose,
  onSelectRoom,
}: RoomDetailDialogProps) {
  const locale = useGuestLocale();
  const titleId = useId();
  const summaryId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastRoomIdRef = useRef<string | null>(null);

  const pricing = useMemo(() => {
    if (!room) {
      return null;
    }

    if (stayDates && stayQuote && stayQuote.nights > 0) {
      const nightly =
        stayQuote.effectiveNightlyRate ??
        Math.round(stayQuote.total / stayQuote.nights);
      const percentOff =
        stayQuote.hasPromotion && stayQuote.baseTotal > 0
          ? Math.round(
              ((stayQuote.baseTotal - stayQuote.total) / stayQuote.baseTotal) * 100,
            )
          : 0;

      return {
        baseRate: room.rate,
        rate: nightly,
        percentOff,
        hasPromotion: stayQuote.hasPromotion && percentOff > 0,
        stayQuote,
      };
    }

    const promo = getActivePromotionForRoom(room.id, promotions, getPropertyTodayIso());
    if (promo) {
      return {
        baseRate: room.rate,
        rate: applyPercentOff(room.rate, promo.percentOff),
        percentOff: promo.percentOff,
        hasPromotion: true,
        stayQuote: null,
      };
    }

    return {
      baseRate: room.rate,
      rate: room.rate,
      percentOff: 0,
      hasPromotion: false,
      stayQuote: null,
    };
  }, [promotions, room, stayDates, stayQuote]);

  const roomIndex = room ? rooms.findIndex((entry) => entry.id === room.id) : -1;
  const previousRoom = roomIndex > 0 ? rooms[roomIndex - 1] : null;
  const nextRoom =
    roomIndex >= 0 && roomIndex < rooms.length - 1 ? rooms[roomIndex + 1] : null;

  useEffect(() => {
    if (room) {
      lastRoomIdRef.current = room.id;
    }
  }, [room]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (room) {
      if (!dialog.open) {
        dialog.showModal();
      }
      return;
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [room]);

  function requestClose() {
    dialogRef.current?.close();
  }

  function handleDialogClose() {
    const closedRoomId = lastRoomIdRef.current;
    onClose();
    requestAnimationFrame(() => {
      focusRoomTrigger(closedRoomId);
    });
  }

  function handleRecoveryNavigate(href: string) {
    requestClose();
    requestAnimationFrame(() => {
      const target = document.querySelector(href);
      if (!target) {
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  }

  if (!room || !pricing) {
    return (
      <dialog
        className="room-detail-dialog"
        onCancel={(event) => {
          event.preventDefault();
          requestClose();
        }}
        onClose={handleDialogClose}
        ref={dialogRef}
      />
    );
  }

  const photos = getRoomPhotos(room);
  const display = guestRoomDisplay(room, locale);
  const bookable = isRoomBookable(availableCount);
  const photoAlt = `${display.name} — ${display.outlookDetails || display.essentials}`;
  const essentials = display.essentials;
  const outlookDetails = display.outlookDetails;
  const availabilityLabel = stayDates
    ? `${formatRoomTypeAvailabilityCount(availableCount, locale)} ${guestCopy(locale, "stayAvailabilityFor")} ${formatStayDateRange(stayDates.arrival, stayDates.departure, locale)}`
    : getRoomAvailabilityLabel(availableCount, locale);

  const priceSummary = (
    <div className="room-detail-dialog__price-summary">
      {pricing.hasPromotion ? (
        <div className="room-detail-dialog__price room-detail-dialog__price--promo">
          <span className="room-detail-dialog__price-was">
            {formatMoneySuffix(pricing.baseRate, currency)}
          </span>
          <strong>{formatMoneySuffix(pricing.rate, currency)}</strong>
          <span className="room-detail-dialog__price-off">
            {guestCopyReplace(locale, "percentOff", { percent: String(pricing.percentOff) })}
          </span>
        </div>
      ) : (
        <strong className="room-detail-dialog__price-now">
          {formatMoneySuffix(pricing.rate, currency)}
        </strong>
      )}
      <span className="room-detail-dialog__unit">{guestCopy(locale, "perNight")}</span>
      {pricing.stayQuote && pricing.stayQuote.nights > 0 ? (
        <span className="room-detail-dialog__stay-total">
          {formatMoneySuffix(pricing.stayQuote.total, currency)} {guestCopy(locale, "total")} ·{" "}
          {pricing.stayQuote.nights}{" "}
          {pricing.stayQuote.nights === 1 ? guestCopy(locale, "night") : guestCopy(locale, "nights")}
        </span>
      ) : null}
    </div>
  );

  return (
    <dialog
      aria-describedby={room.summary.trim() ? summaryId : undefined}
      aria-labelledby={titleId}
      className="room-detail-dialog"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={handleDialogClose}
      ref={dialogRef}
    >
      <div className="room-detail-dialog__panel">
        <div className="room-detail-dialog__scroll">
          <div className="room-detail-dialog__header">
            <h2 id={titleId}>{display.name}</h2>
            <button
              aria-label={guestCopy(locale, "closeRoom")}
              className="button button--quiet room-detail-dialog__close"
              onClick={requestClose}
              type="button"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>

          {rooms.length > 1 && onSelectRoom ? (
            <div
              aria-label={guestCopy(locale, "otherRooms")}
              className="room-detail-dialog__room-nav"
              role="navigation"
            >
              <button
                aria-label={guestCopy(locale, "previousRoom")}
                className="button button--quiet room-detail-dialog__room-nav-btn"
                disabled={!previousRoom}
                onClick={() => previousRoom && onSelectRoom(previousRoom.id)}
                type="button"
              >
                {guestCopy(locale, "prev")}
              </button>
              <span
                aria-live="polite"
                className="room-detail-dialog__room-nav-count"
              >
                {guestCopyReplace(locale, "roomCount", {
                  current: String(roomIndex + 1),
                  total: String(rooms.length),
                })}
              </span>
              <button
                aria-label={guestCopy(locale, "nextRoom")}
                className="button button--quiet room-detail-dialog__room-nav-btn"
                disabled={!nextRoom}
                onClick={() => nextRoom && onSelectRoom(nextRoom.id)}
                type="button"
              >
                {guestCopy(locale, "next")}
              </button>
            </div>
          ) : null}

          <PhotoCarousel
            alt={photoAlt}
            className="room-detail-dialog__carousel"
            photos={photos}
            placeholder={
              <div
                className={`room-figure room-figure--${room.tone} room-detail-dialog__photo room-detail-dialog__photo--placeholder`}
              >
                <span>{display.shortName}</span>
              </div>
            }
            showThumbnails
            sizes="(max-width: 719px) 100vw, min(48rem, 92vw)"
          />

          <div className="room-detail-dialog__body">
            <p className="room-detail-dialog__essentials">{essentials}</p>
            {outlookDetails ? (
              <p className="room-detail-dialog__outlook">{outlookDetails}</p>
            ) : null}
            <RoomSummaryList id={summaryId} summary={display.summary} variant="detail" />
            <RoomAmenitiesList
              amenities={display.amenities}
              heading={guestCopy(locale, "included")}
              label={guestCopyReplace(locale, "amenitiesLabel", { room: display.name })}
            />

            <div
              className={`room-status ${
                bookable ? "room-status--available" : "room-status--full"
              }`}
            >
              <span aria-hidden="true" />
              {availabilityLabel}
            </div>
          </div>
        </div>

        <div className="room-detail-dialog__footer">
          {bookable ? (
            <>
              {priceSummary}
              <div className="room-detail-dialog__actions">
                <BookRoomLink
                  arrival={stayDates?.arrival}
                  className="button button--primary"
                  departure={stayDates?.departure}
                  onNavigate={requestClose}
                  roomId={room.id}
                >
                  {guestCopy(locale, "bookNow")}
                </BookRoomLink>
              </div>
            </>
          ) : (
            <>
              <p className="room-detail-dialog__recovery-lede">
                {guestCopy(locale, "roomFullRecovery")}
              </p>
              <div className="room-detail-dialog__actions room-detail-dialog__actions--recovery">
                <button
                  className="button button--primary"
                  onClick={() => handleRecoveryNavigate("#dates")}
                  type="button"
                >
                  {guestCopy(locale, "changeDates")}
                </button>
                <button
                  className="button button--secondary"
                  onClick={() => handleRecoveryNavigate("#rooms")}
                  type="button"
                >
                  {guestCopy(locale, "seeRooms")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
