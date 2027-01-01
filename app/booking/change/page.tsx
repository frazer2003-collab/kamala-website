import Link from "next/link";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestStayChange } from "@/components/guest-stay-change";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy, guestCopyReplace } from "@/lib/guest-site-copy";
import { isBankTransferAvailable } from "@/lib/bank-transfer";
import { getGuestChatPath } from "@/lib/booking-chat";
import { getBookingStayTotal, loadStayForChange } from "@/lib/guest-stay-change-server";
import { getPropertySettings } from "@/lib/property-settings";
import { guestRoomDisplay } from "@/lib/guest-room-copy";
import { getPublicRooms, getRoomForBooking } from "@/lib/rooms";
import { formatStayDateRange } from "@/lib/stay-dates";
import { getStripePublishableKey, hasStripeClientConfig } from "@/lib/stripe";
import "@/app/guest-stay-change.css";

export const dynamic = "force-dynamic";

export default async function BookingChangePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; payment_intent?: string; lang?: string }>;
}) {
  const { token, payment_intent: returnedPaymentIntent, lang } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(lang);
  const guestQuery = new URLSearchParams();
  if (token) guestQuery.set("token", token);
  if (returnedPaymentIntent) guestQuery.set("payment_intent", returnedPaymentIntent);
  if (lang) guestQuery.set("lang", lang);
  const search = guestQuery.toString();
  const settings = await getPropertySettings();
  const stay = token ? await loadStayForChange(token) : null;

  if (!token || !stay || stay.status !== "ok") {
    return (
      <main className="guest-site site-shell" lang={locale}>
        <GuestPageFrame
          explicit={explicit}
          locale={locale}
          path="/booking/change"
          propertyName={settings.propertyName}
          search={search}
        >
        <GuestTopbar
          locale={locale}
          path="/booking/change"
          search={search}
          settings={settings}
        />
        <section className="section booking-result">
          <h1>{guestCopy(locale, "linkInvalid")}</h1>
          <p>{guestCopy(locale, "stayChangeInvalidBody")}</p>
          <Link className="button button--primary" href="/">
            {guestCopyReplace(locale, "backToProperty", { property: settings.propertyName })}
          </Link>
        </section>
        <SiteFooter locale={locale} settings={settings} />
        </GuestPageFrame>
      </main>
    );
  }

  const { booking, eligibility, todayIso } = stay;
  const chatPath = getGuestChatPath(token);
  const currentStay = `${booking.room_name} · ${formatStayDateRange(booking.arrival_date, booking.departure_date)}`;

  if (!eligibility.ok && !returnedPaymentIntent) {
    let heading = guestCopy(locale, "stayChangeCannotHeading");
    let body = guestCopy(locale, "stayChangeCannotBody");

    if (eligibility.reason === "not-confirmed") {
      heading = guestCopy(locale, "stayChangeUnconfirmedHeading");
      body = guestCopy(locale, "stayChangeUnconfirmedBody");
    } else if (eligibility.reason === "stay-started") {
      heading = guestCopy(locale, "stayChangeStartedHeading");
      body = guestCopy(locale, "stayChangeStartedBody");
    } else if (eligibility.reason === "change-pending") {
      const pendingRoomRecord = booking.pending_room_id
        ? await getRoomForBooking(booking.pending_room_id)
        : null;
      const pendingRoom = pendingRoomRecord
        ? guestRoomDisplay(pendingRoomRecord, locale).name
        : booking.room_name;
      heading = guestCopy(locale, "stayChangeCheckingHeading");
      body = guestCopyReplace(locale, "stayChangeCheckingBody", {
        room: pendingRoom,
        dates: formatStayDateRange(
          booking.pending_arrival_date ?? booking.arrival_date,
          booking.pending_departure_date ?? booking.departure_date,
          locale,
        ),
      });
    }

    return (
      <main className="guest-site site-shell" lang={locale}>
        <GuestPageFrame
          explicit={explicit}
          locale={locale}
          path="/booking/change"
          propertyName={settings.propertyName}
          search={search}
        >
        <GuestTopbar
          locale={locale}
          path="/booking/change"
          search={search}
          settings={settings}
        />
        <section className="section booking-result stay-change">
          <h1>{heading}</h1>
          <p className="stay-change__now">{currentStay}</p>
          <p>{body}</p>
          <Link className="button button--primary" href={chatPath}>
            {guestCopy(locale, "messageUs")}
          </Link>
        </section>
        <SiteFooter locale={locale} settings={settings} />
        </GuestPageFrame>
      </main>
    );
  }

  const rooms = await getPublicRooms();
  const bankTransfer = {
    promptPayId: settings.promptPayId,
    bankName: settings.bankName,
    accountName: settings.accountName,
    accountNumber: settings.accountNumber,
  };

  return (
    <main className="guest-site site-shell" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/booking/change"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar
        locale={locale}
        path="/booking/change"
        search={search}
        settings={settings}
      />
      <section className="section stay-change">
        <GuestStayChange
          bankTransfer={
            isBankTransferAvailable(bankTransfer, settings.currency) ? bankTransfer : null
          }
          chatPath={chatPath}
          currency={settings.currency}
          current={{
            roomId: booking.room_id,
            roomName:
              rooms.find((room) => room.id === booking.room_id)
                ? guestRoomDisplay(
                    rooms.find((room) => room.id === booking.room_id)!,
                    locale,
                  ).name
                : booking.room_name,
            arrivalDate: booking.arrival_date,
            departureDate: booking.departure_date,
            nights: booking.nights,
            paidAmount: booking.deposit_paid_at ? getBookingStayTotal(booking) : null,
          }}
          guestName={booking.guest_name}
          publishableKey={hasStripeClientConfig() ? getStripePublishableKey() : null}
          returnedPaymentIntent={returnedPaymentIntent ?? null}
          rooms={rooms.map((room) => {
            const display = guestRoomDisplay(room, locale);
            return {
              id: room.id,
              name: display.name,
              sleeps: display.sleeps,
            };
          })}
          todayIso={todayIso}
          token={token}
        />
      </section>
      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
