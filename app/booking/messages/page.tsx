import type { Viewport } from "next";
import Link from "next/link";
import { BookingChat } from "@/components/booking-chat";
import { GuestConversationActions } from "@/components/guest-conversation-actions";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy, guestCopyReplace } from "@/lib/guest-site-copy";
import {
  getBookingByConversationToken,
  getGuestChangePath,
  isChatReadOnly,
} from "@/lib/booking-chat";
import { getPropertyTodayIso } from "@/lib/calendar";
import {
  canGuestCancelStay,
  canGuestChangeStay,
} from "@/lib/guest-stay-change";
import { hasPendingStayChange } from "@/lib/guest-stay-change-server";
import { guestRoomDisplay } from "@/lib/guest-room-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { getRoomForBooking } from "@/lib/rooms";
import { countStayNights, formatStayDateRange } from "@/lib/stay-dates";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
};

export default async function BookingMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; lang?: string }>;
}) {
  const { token, lang } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(lang);
  const guestQuery = new URLSearchParams();
  if (token) guestQuery.set("token", token);
  if (lang) guestQuery.set("lang", lang);
  const search = guestQuery.toString();
  const settings = await getPropertySettings();
  const booking = token ? await getBookingByConversationToken(token) : null;

  if (!token || !booking) {
    return (
      <main className="guest-site site-shell" lang={locale}>
        <GuestPageFrame
          explicit={explicit}
          locale={locale}
          path="/booking/messages"
          propertyName={settings.propertyName}
          search={search}
        >
        <GuestTopbar
          locale={locale}
          path="/booking/messages"
          search={search}
          settings={settings}
        />
        <section className="section booking-result">
          <h1>{guestCopy(locale, "linkInvalid")}</h1>
          <p>{guestCopy(locale, "messagesInvalidBody")}</p>
          <Link className="button button--primary" href="/">
            {guestCopyReplace(locale, "backToProperty", { property: settings.propertyName })}
          </Link>
        </section>
        <SiteFooter locale={locale} settings={settings} />
        </GuestPageFrame>
      </main>
    );
  }

  const todayIso = getPropertyTodayIso();
  const room = await getRoomForBooking(booking.room_id);
  const roomName = room ? guestRoomDisplay(room, locale).name : booking.room_name;
  const pendingChange = hasPendingStayChange(booking);
  const canModify = canGuestChangeStay({
    status: booking.status,
    arrivalDate: booking.arrival_date,
    todayIso,
    hasPendingChange: pendingChange,
  }).ok;
  const canCancel = canGuestCancelStay({
    status: booking.status,
    arrivalDate: booking.arrival_date,
    todayIso,
    hasPendingChange: pendingChange,
    daysUntilArrival: countStayNights(todayIso, booking.arrival_date),
  }).ok;

  return (
    <main className="guest-site site-shell guest-site--conversation" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/booking/messages"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar
        locale={locale}
        path="/booking/messages"
        search={search}
        settings={settings}
      />
      <section className="section booking-chat-page booking-chat-page--conversation">
        <header className="booking-chat-page__intro-block">
          <h1>{guestCopyReplace(locale, "helloGuest", { name: booking.guest_name })}</h1>
          <p className="booking-chat-page__stay">
            {roomName} · {formatStayDateRange(booking.arrival_date, booking.departure_date, locale)}
          </p>
          <p className="booking-chat-page__intro">{guestCopy(locale, "messagesIntro")}</p>
          <GuestConversationActions
            canCancel={canCancel}
            canModify={canModify}
            changeHref={getGuestChangePath(token)}
            locale={locale}
            token={token}
          />
        </header>
        <div className="booking-chat-page__chat">
          <BookingChat
            locale={locale}
            readOnly={isChatReadOnly(booking.status)}
            token={token}
            variant="guest"
          />
        </div>
        <Link className="button button--secondary booking-chat-page__back" href="/">
          {guestCopyReplace(locale, "backToProperty", { property: settings.propertyName })}
        </Link>
      </section>
      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
