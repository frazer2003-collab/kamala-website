import { calculateStripeChargeAmount } from "@/lib/payment-pricing";
import { guestCopy, guestCopyReplace } from "@/lib/guest-site-copy";
import type { Locale } from "@/lib/i18n";
import { guestBankRefundSentence, guestCardRefundSentence } from "@/lib/refund-notice";

/** How the guest paid for the stay they are changing. */
export type StayChangePayment = "card" | "bank" | "unpaid";

/** How the guest pays the extra for a dearer stay — same choice as checkout. */
export type StayChangePayMethod = "card" | "bank";

export type StayChangeCardCharge = { surcharge: number; totalDue: number };

export type StayChangeOutcome =
  | { kind: "same"; newTotal: number }
  | { kind: "unpaid"; newTotal: number }
  | {
      kind: "pay-more";
      newTotal: number;
      difference: number;
      /** Null when card payments are off or the charge is under the processor minimum. */
      card: StayChangeCardCharge | null;
      bank: boolean;
      /** Method shown first: how they paid for the stay, when still offered. */
      preferred: StayChangePayMethod | null;
    }
  | { kind: "refund-card"; newTotal: number; difference: number }
  | { kind: "refund-bank"; newTotal: number; difference: number };

export type StayChangeEligibility =
  | { ok: true }
  | { ok: false; reason: "not-confirmed" | "stay-started" | "change-pending" };

export function resolveStayChangePayment(booking: {
  depositPaidAt: string | null;
  stripePaymentIntentId: string | null;
}): StayChangePayment {
  if (!booking.depositPaidAt) {
    return "unpaid";
  }
  return booking.stripePaymentIntentId ? "card" : "bank";
}

/** Guests may change a confirmed stay until the day they arrive. */
export function canGuestChangeStay({
  status,
  arrivalDate,
  todayIso,
  hasPendingChange,
}: {
  status: string;
  arrivalDate: string;
  todayIso: string;
  hasPendingChange: boolean;
}): StayChangeEligibility {
  if (status !== "confirmed") {
    return { ok: false, reason: "not-confirmed" };
  }
  if (arrivalDate <= todayIso) {
    return { ok: false, reason: "stay-started" };
  }
  if (hasPendingChange) {
    return { ok: false, reason: "change-pending" };
  }
  return { ok: true };
}

/** Free online cancel when check-in is more than this many days away. */
export const GUEST_FREE_CANCEL_MIN_DAYS = 3;

export type StayCancelEligibility =
  | { ok: true }
  | { ok: false; reason: "not-confirmed" | "too-close" | "change-pending" };

/**
 * Guests may cancel online when arrival is more than 3 days after today
 * (matches the site cancellation policy).
 */
export function canGuestCancelStay({
  status,
  arrivalDate,
  todayIso,
  hasPendingChange,
  daysUntilArrival,
}: {
  status: string;
  arrivalDate: string;
  todayIso: string;
  hasPendingChange: boolean;
  /** Whole nights from today to arrival; null when arrival is not after today. */
  daysUntilArrival: number | null;
}): StayCancelEligibility {
  if (status !== "confirmed") {
    return { ok: false, reason: "not-confirmed" };
  }
  if (hasPendingChange) {
    return { ok: false, reason: "change-pending" };
  }
  if (
    arrivalDate <= todayIso ||
    daysUntilArrival === null ||
    daysUntilArrival <= GUEST_FREE_CANCEL_MIN_DAYS
  ) {
    return { ok: false, reason: "too-close" };
  }
  return { ok: true };
}

export function isSameStay(
  current: { roomId: string; arrivalDate: string; departureDate: string },
  next: { roomId: string; arrivalDate: string; departureDate: string },
) {
  return (
    current.roomId === next.roomId &&
    current.arrivalDate === next.arrivalDate &&
    current.departureDate === next.departureDate
  );
}

/**
 * What changing the stay costs or returns. Extra money can be paid by card
 * (with the card fee on the extra only) or bank transfer, like checkout.
 * A refund returns the stay difference on the rail they paid with, not the old fee.
 * A tiny extra that only a card could take, but is under the card minimum, is waived.
 */
export function resolveStayChangeOutcome({
  currentTotal,
  newTotal,
  payment,
  minimumCardCharge = 0,
  cardAvailable = true,
  bankAvailable = true,
}: {
  currentTotal: number;
  newTotal: number;
  payment: StayChangePayment;
  minimumCardCharge?: number;
  cardAvailable?: boolean;
  bankAvailable?: boolean;
}): StayChangeOutcome {
  const current = Math.max(0, Math.round(currentTotal));
  const next = Math.max(0, Math.round(newTotal));
  const difference = next - current;

  if (payment === "unpaid") {
    return { kind: "unpaid", newTotal: next };
  }

  if (difference === 0) {
    return { kind: "same", newTotal: next };
  }

  if (difference > 0) {
    const charge = calculateStripeChargeAmount(difference);
    const underMinimum = charge.totalDue < minimumCardCharge;
    const card =
      cardAvailable && !underMinimum
        ? { surcharge: charge.surcharge, totalDue: charge.totalDue }
        : null;

    if (!card && !bankAvailable && cardAvailable && underMinimum) {
      return { kind: "same", newTotal: next };
    }

    const preferred: StayChangePayMethod | null =
      payment === "card" && card
        ? "card"
        : payment === "bank" && bankAvailable
          ? "bank"
          : bankAvailable
            ? "bank"
            : card
              ? "card"
              : null;

    return {
      kind: "pay-more",
      newTotal: next,
      difference,
      card,
      bank: bankAvailable,
      preferred,
    };
  }

  return payment === "card"
    ? { kind: "refund-card", newTotal: next, difference: -difference }
    : { kind: "refund-bank", newTotal: next, difference: -difference };
}

/** One plain sentence about money, and the label for the single button. */
export function describeStayChangeOutcome(
  outcome: StayChangeOutcome,
  formatAmount: (amount: number) => string,
  method?: StayChangePayMethod,
  locale: Locale = "en",
): { sentence: string; action: string } {
  const update = guestCopy(locale, "stayChangeUpdate");
  switch (outcome.kind) {
    case "same":
      return { sentence: guestCopy(locale, "stayChangeNoExtra"), action: update };
    case "unpaid":
      return {
        sentence: guestCopyReplace(locale, "stayChangeNewTotal", {
          amount: formatAmount(outcome.newTotal),
        }),
        action: update,
      };
    case "pay-more": {
      const payBy = method ?? outcome.preferred;
      if (payBy === "card" && outcome.card) {
        return {
          sentence: guestCopyReplace(locale, "stayChangePayMoreCard", {
            amount: formatAmount(outcome.difference),
            fee: formatAmount(outcome.card.surcharge),
          }),
          action: guestCopyReplace(locale, "stayChangePayAmount", {
            amount: formatAmount(outcome.card.totalDue),
          }),
        };
      }
      return {
        sentence: guestCopyReplace(locale, "stayChangeTransferMore", {
          amount: formatAmount(outcome.difference),
        }),
        action: guestCopyReplace(locale, "stayChangeSentAmount", {
          amount: formatAmount(outcome.difference),
        }),
      };
    }
    case "refund-card":
      return {
        sentence:
          locale === "th"
            ? guestCopyReplace(locale, "stayChangeCardRefund", {
                amount: formatAmount(outcome.difference),
              })
            : guestCardRefundSentence(formatAmount(outcome.difference)),
        action: update,
      };
    case "refund-bank":
      return {
        sentence:
          locale === "th"
            ? guestCopyReplace(locale, "stayChangeBankRefund", {
                amount: formatAmount(outcome.difference),
              })
            : guestBankRefundSentence(formatAmount(outcome.difference)),
        action: update,
      };
  }
}
