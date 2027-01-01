"use server";

import { formatMoney } from "@/lib/currency";
import { getRequestGuestLocale } from "@/lib/guest-locale";
import { localizeStayChangeMessage } from "@/lib/guest-site-copy";
import {
  describeStayChangeOutcome,
  type StayChangeOutcome,
  type StayChangePayMethod,
} from "@/lib/guest-stay-change";
import {
  applyPaidStayChange,
  applyStayChange,
  loadStayForChange,
  quoteStayChange,
  type ApplyStayChangeResult,
  type StayChangeTarget,
} from "@/lib/guest-stay-change-server";
import { getPropertySettings } from "@/lib/property-settings";
import { getStripe, hasStripeServerConfig } from "@/lib/stripe";

export type GuestStayChangeQuote =
  | {
      ok: true;
      nights: number;
      newTotal: number;
      kind: StayChangeOutcome["kind"];
      sentence: string;
      action: string;
      /** Set when the new stay costs more: the guest picks card or bank, like checkout. */
      payMore: {
        difference: number;
        card: { surcharge: number; totalDue: number } | null;
        bank: boolean;
        preferred: StayChangePayMethod | null;
      } | null;
    }
  | { ok: false; message: string };

async function loadEligibleStay(token: string) {
  const stay = await loadStayForChange(token);
  if (stay.status !== "ok" || !stay.eligibility.ok) {
    return null;
  }
  return stay.booking;
}

export async function quoteGuestStayChange(
  token: string,
  target: StayChangeTarget,
): Promise<GuestStayChangeQuote> {
  const locale = await getRequestGuestLocale();
  const booking = await loadEligibleStay(token);
  if (!booking) {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "This stay can’t be changed online. Message us instead.",
        locale,
      ),
    };
  }

  const quote = await quoteStayChange(booking, target);
  if (!quote.ok) {
    return { ok: false, message: localizeStayChangeMessage(quote.message, locale) };
  }

  const settings = await getPropertySettings();
  const copy = describeStayChangeOutcome(
    quote.outcome,
    (amount) => formatMoney(amount, settings.currency),
    undefined,
    locale,
  );
  return {
    ok: true,
    nights: quote.nights,
    newTotal: quote.newTotal,
    kind: quote.outcome.kind,
    sentence: copy.sentence,
    action: copy.action,
    payMore:
      quote.outcome.kind === "pay-more"
        ? {
            difference: quote.outcome.difference,
            card: quote.outcome.card,
            bank: quote.outcome.bank,
            preferred: quote.outcome.preferred,
          }
        : null,
  };
}

export async function submitGuestStayChange(
  token: string,
  target: StayChangeTarget,
  expectedTotal: number,
  method?: StayChangePayMethod,
): Promise<ApplyStayChangeResult> {
  const locale = await getRequestGuestLocale();
  const booking = await loadEligibleStay(token);
  if (!booking) {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "This stay can’t be changed online. Message us instead.",
        locale,
      ),
    };
  }

  const quote = await quoteStayChange(booking, target);
  if (!quote.ok) {
    return { ok: false, message: localizeStayChangeMessage(quote.message, locale) };
  }
  if (quote.newTotal !== expectedTotal) {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "The price for these dates just changed. Check the new amount and try again.",
        locale,
      ),
    };
  }

  const result = await applyStayChange(booking, quote, method);
  if (!result.ok) {
    return { ok: false, message: localizeStayChangeMessage(result.message, locale) };
  }
  return result;
}

/** Runs after the card form succeeds (or Stripe redirects back) so the guest sees the result at once. */
export async function cancelGuestBooking(
  token: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { cancelGuestStayByToken } = await import(
    "@/lib/guest-stay-cancel-server"
  );
  const locale = await getRequestGuestLocale();
  const result = await cancelGuestStayByToken(token);
  if (!result.ok) {
    const { localizeGuestVisibleMessage } = await import("@/lib/guest-site-copy");
    return { ok: false, message: localizeGuestVisibleMessage(result.message, locale) };
  }
  return result;
}

export async function finishGuestCardStayChange(
  token: string,
  paymentIntentId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const stay = await loadStayForChange(token);
  const locale = await getRequestGuestLocale();
  if (stay.status !== "ok" || !paymentIntentId || !hasStripeServerConfig()) {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "We couldn’t confirm the payment. Message us and we’ll check.",
        locale,
      ),
    };
  }

  let intent;
  try {
    intent = await getStripe().paymentIntents.retrieve(paymentIntentId);
  } catch {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "We couldn’t confirm the payment. Message us and we’ll check.",
        locale,
      ),
    };
  }

  if (intent.metadata?.stay_change_booking_id !== stay.booking.id) {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "We couldn’t confirm the payment. Message us and we’ll check.",
        locale,
      ),
    };
  }

  if (intent.status === "processing") {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "Your payment is still processing. We’ll update your stay as soon as it clears.",
        locale,
      ),
    };
  }

  const result = await applyPaidStayChange(intent);
  if (result.status === "applied" || result.status === "already-applied") {
    return { ok: true };
  }
  if (result.status === "refunded") {
    return {
      ok: false,
      message: localizeStayChangeMessage(
        "Someone booked those nights while you were paying, so your stay is unchanged and we refunded the payment to your card.",
        locale,
      ),
    };
  }
  return {
    ok: false,
    message: localizeStayChangeMessage(
      "The payment didn’t go through. Your stay is unchanged.",
      locale,
    ),
  };
}
