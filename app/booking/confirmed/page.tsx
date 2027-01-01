import Link from "next/link";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { fulfillBookingDeposit } from "@/lib/booking-payments";
import { resolveGuestConversationUrl } from "@/lib/booking-chat";
import { readGuestLanguage } from "@/lib/guest-locale";
import { t, tReplace } from "@/lib/i18n";
import { guestRoomDisplay } from "@/lib/guest-room-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { getRoomForBooking } from "@/lib/rooms";
import { createStaffSupabaseClient } from "@/lib/supabase";
import { getStripe, hasStripeServerConfig } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function BookingConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{
    booking_id?: string;
    payment_intent?: string;
    redirect_status?: string;
    session_id?: string;
    locale?: string;
  }>;
}) {
  const {
    booking_id: bookingId,
    payment_intent: paymentIntentId,
    session_id: sessionId,
    locale: localeParam,
  } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(localeParam);
  const search = localeParam ? `lang=${localeParam}` : "";
  const settings = await getPropertySettings();
  let roomName = locale === "th" ? "ห้องของคุณ" : "your room";
  let chatUrl: string | null = null;
  let paymentPending = false;
  let overbooked = false;

  if (hasStripeServerConfig()) {
    try {
      let resolvedBookingId = bookingId ?? null;
      let resolvedPaymentIntentId = paymentIntentId ?? null;

      if (sessionId) {
        const session = await getStripe().checkout.sessions.retrieve(sessionId);
        resolvedBookingId = session.metadata?.booking_id ?? resolvedBookingId;
        if (!resolvedPaymentIntentId && typeof session.payment_intent === "string") {
          resolvedPaymentIntentId = session.payment_intent;
        }
      }

      if (resolvedPaymentIntentId && !resolvedBookingId) {
        const paymentIntent = await getStripe().paymentIntents.retrieve(resolvedPaymentIntentId);
        resolvedBookingId = paymentIntent.metadata?.booking_id ?? null;
      }

      if (resolvedBookingId) {
        const supabase = createStaffSupabaseClient();
        const { data: booking } = await supabase
          .from("booking_requests")
          .select("room_id, room_name, conversation_token, deposit_paid_at, guest_email")
          .eq("id", resolvedBookingId)
          .maybeSingle();

        if (booking?.room_id) {
          const room = await getRoomForBooking(booking.room_id);
          roomName = room ? guestRoomDisplay(room, locale).name : (booking.room_name ?? roomName);
        } else if (booking?.room_name) {
          roomName = booking.room_name;
        }

        // Never trust redirect_status alone — only Stripe-verified PaymentIntents.
        if (!booking?.deposit_paid_at && (resolvedPaymentIntentId || sessionId)) {
          const result = await fulfillBookingDeposit({
            bookingId: resolvedBookingId,
            paymentIntentId: resolvedPaymentIntentId,
            checkoutSessionId: sessionId ?? null,
          });

          if (result.ok) {
            overbooked = Boolean(result.overbooked);
            const { data: paidBooking } = await supabase
              .from("booking_requests")
              .select("conversation_token, guest_email")
              .eq("id", resolvedBookingId)
              .maybeSingle();
            chatUrl = await resolveGuestConversationUrl({
              bookingId: resolvedBookingId,
              conversationToken:
                paidBooking?.conversation_token ??
                booking?.conversation_token ??
                null,
              guestEmail:
                paidBooking?.guest_email ?? booking?.guest_email ?? "",
            });
          } else {
            paymentPending = true;
          }
        } else if (booking?.deposit_paid_at) {
          chatUrl = await resolveGuestConversationUrl({
            bookingId: resolvedBookingId,
            conversationToken: booking.conversation_token,
            guestEmail: booking.guest_email,
          });
        } else if (!booking?.deposit_paid_at) {
          paymentPending = true;
        }
      } else {
        paymentPending = true;
      }
    } catch {
      paymentPending = true;
    }
  }

  const title = paymentPending
    ? t(locale, "confirmedPendingTitle")
    : overbooked
      ? t(locale, "confirmedOverbookedTitle")
      : t(locale, "confirmedTitle");
  const body = paymentPending
    ? t(locale, "confirmedPendingBody")
    : overbooked
      ? tReplace(locale, "confirmedOverbookedBody", { room: roomName })
      : tReplace(locale, "confirmedBody", { room: roomName });

  return (
    <main className="guest-site site-shell" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/booking/confirmed"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar
        locale={locale}
        path="/booking/confirmed"
        search={search}
        settings={settings}
      />
      <section className="section booking-result">
        <h1>{title}</h1>
        <p>{body}</p>
        {chatUrl ? (
          <>
            <p>{t(locale, "confirmedChatHint")}</p>
            <p>
              <Link className="button button--primary" href={chatUrl}>
                {t(locale, "openBookingConversation")}
              </Link>
            </p>
          </>
        ) : null}
        <p>
          <Link className="button button--quiet" href="/">
            {t(locale, "backToHome")}
          </Link>
        </p>
      </section>
      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
