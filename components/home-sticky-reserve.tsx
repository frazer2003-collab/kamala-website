"use client";

import { useEffect, useState } from "react";
import {
  SELECT_ROOM_EVENT,
  SELECT_ROOM_STORAGE_KEY,
  type SelectRoomDetail,
} from "@/components/book-room-link";
import { useGuestLocale } from "@/components/guest-locale-provider";
import { guestRoomDisplay } from "@/lib/guest-room-copy";
import { guestCopy } from "@/lib/guest-site-copy";
import type { Room } from "@/lib/content";
import { scrollToBookingForm } from "@/lib/scroll-to-booking";

type HomeStickyReserveProps = {
  initialRoomId?: string;
  rooms: Room[];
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

export function HomeStickyReserve({ initialRoomId, rooms }: HomeStickyReserveProps) {
  const locale = useGuestLocale();
  const [roomId, setRoomId] = useState(initialRoomId);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (initialRoomId) {
      return;
    }

    const stored = readStoredSelection();
    if (stored?.roomId) {
      setRoomId(stored.roomId);
    }

    function handleSelect(event: Event) {
      const detail = (event as CustomEvent<SelectRoomDetail>).detail;
      if (detail?.roomId) {
        setRoomId(detail.roomId);
      }
    }

    window.addEventListener(SELECT_ROOM_EVENT, handleSelect);
    return () => window.removeEventListener(SELECT_ROOM_EVENT, handleSelect);
  }, [initialRoomId]);

  useEffect(() => {
    if (!roomId || typeof IntersectionObserver === "undefined") {
      setVisible(Boolean(roomId));
      return;
    }

    let observer: IntersectionObserver | null = null;
    let observed: Element | null = null;

    function watchBooking() {
      const booking = document.getElementById("booking");
      if (!booking || booking === observed) {
        return;
      }

      observer?.disconnect();
      observed = booking;
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry) {
            setVisible(!entry.isIntersecting);
          }
        },
        // Hide before the bar can sit on top of the checkout fields.
        { rootMargin: "0px 0px 80px 0px", threshold: 0 },
      );
      observer.observe(booking);
    }

    watchBooking();
    // The checkout form replaces a loading shell after Book now. Re-bind when that node changes.
    const interval = window.setInterval(() => {
      watchBooking();
      if (document.getElementById("booking")?.querySelector(".booking-form")) {
        window.clearInterval(interval);
      }
    }, 150);

    return () => {
      window.clearInterval(interval);
      observer?.disconnect();
    };
  }, [roomId]);

  const room = rooms.find((entry) => entry.id === roomId);

  if (!room || !visible) {
    return null;
  }

  return (
    <>
      <div className="home-sticky-reserve" role="region" aria-label={guestCopy(locale, "continueBooking")}>
        <p className="home-sticky-reserve__label">
          <span className="home-sticky-reserve__room">{guestRoomDisplay(room, locale).name}</span>
          <span className="home-sticky-reserve__sep" aria-hidden="true">
            ·
          </span>
          <span>{guestCopy(locale, "readyToBook")}</span>
        </p>
        <a
          className="button button--primary home-sticky-reserve__cta"
          href="#booking"
          onClick={(event) => {
            event.preventDefault();
            scrollToBookingForm();
          }}
        >
          {guestCopy(locale, "bookNow")}
        </a>
      </div>
      <div aria-hidden="true" className="home-sticky-reserve__spacer" />
    </>
  );
}
