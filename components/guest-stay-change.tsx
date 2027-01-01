"use client";

import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe, type StripeElementsOptions } from "@stripe/stripe-js";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  finishGuestCardStayChange,
  quoteGuestStayChange,
  submitGuestStayChange,
  type GuestStayChangeQuote,
} from "@/app/booking/change/actions";
import { hasBankAccountDetails, type BankTransferDetails } from "@/lib/bank-transfer";
import { formatMoney, type PropertyCurrency } from "@/lib/currency";
import type { StayChangePayMethod } from "@/lib/guest-stay-change";
import { t } from "@/lib/i18n";
import { buildPromptPayPayload } from "@/lib/promptpay";

const GuestStayCalendar = dynamic(
  () =>
    import("@/components/guest-stay-calendar").then(
      (module) => module.GuestStayCalendar,
    ),
  { ssr: false },
);

let stripePromise: ReturnType<typeof loadStripe> | null = null;

function getStripePromise(publishableKey: string) {
  if (!stripePromise) {
    stripePromise = loadStripe(publishableKey);
  }
  return stripePromise;
}

type CurrentStay = {
  roomId: string;
  roomName: string;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  paidAmount: number | null;
};

type RoomChoice = { id: string; name: string; sleeps: string };

type Phase =
  | { step: "choose" }
  | { step: "done"; kind: "applied" | "bank-pending"; showStay: boolean }
  | { step: "finishing" };

function formatDay(iso: string) {
  if (!iso) {
    return "—";
  }
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}

function formatRange(arrival: string, departure: string) {
  const short = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
  return `${short.format(new Date(`${arrival}T00:00:00`))} – ${short.format(new Date(`${departure}T00:00:00`))}`;
}

function nightsLabel(count: number) {
  return `${count} night${count === 1 ? "" : "s"}`;
}

function countNights(arrival: string, departure: string) {
  const ms =
    new Date(`${departure}T00:00:00`).getTime() -
    new Date(`${arrival}T00:00:00`).getTime();
  return Math.max(0, Math.round(ms / 86_400_000));
}

const stripeAppearance: StripeElementsOptions["appearance"] = {
  theme: "stripe",
  variables: {
    colorPrimary: "#7a2430",
    colorBackground: "#ffffff",
    colorText: "#24191b",
    colorDanger: "#9b2c2c",
    fontFamily:
      '"Plus Jakarta Sans", "Aptos", "Segoe UI", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
    borderRadius: "0.75rem",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { border: "1px solid #e2d7d9", boxShadow: "none" },
    ".Input:focus": {
      border: "1px solid #7a2430",
      boxShadow: "0 0 0 3px rgba(122, 36, 48, 0.12)",
    },
  },
};

function CardTopUpForm({
  totalDue,
  currency,
  returnUrl,
  onPaid,
}: {
  totalDue: number;
  currency: PropertyCurrency;
  returnUrl: string;
  onPaid: (paymentIntentId: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  async function handlePay(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements) {
      return;
    }
    setIsPaying(true);
    setError(null);

    const result = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      redirect: "if_required",
    });

    if (result.error) {
      setError(result.error.message || "The payment didn’t go through. Please try again.");
      setIsPaying(false);
      return;
    }
    onPaid(result.paymentIntent.id);
  }

  return (
    <form className="stay-change__card" onSubmit={handlePay}>
      <div className="booking-payment__element">
        <PaymentElement
          options={{
            layout: "tabs",
            paymentMethodOrder: ["card"],
            wallets: { applePay: "never", googlePay: "never" },
          }}
        />
      </div>
      {error ? (
        <p className="form-message form-message--error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="stay-change__actions">
        <button
          className="button button--primary"
          disabled={!stripe || !elements || isPaying}
          type="submit"
        >
          {isPaying ? "Paying…" : `Pay ${formatMoney(totalDue, currency)}`}
        </button>
      </div>
    </form>
  );
}

type PayMore = NonNullable<Extract<GuestStayChangeQuote, { ok: true }>["payMore"]>;

/** Checkout-style payment for the extra: bank transfer or card, guest's choice. */
function PayMorePanel({
  bankTransfer,
  currency,
  onBankSent,
  onCardPaid,
  payMore,
  publishableKey,
  returnUrl,
  startPayment,
}: {
  bankTransfer: BankTransferDetails | null;
  currency: PropertyCurrency;
  onBankSent: () => Promise<string | null>;
  onCardPaid: (paymentIntentId: string) => void;
  payMore: PayMore;
  publishableKey: string | null;
  returnUrl: string;
  startPayment: () => Promise<
    { ok: true; clientSecret: string } | { ok: false; message: string }
  >;
}) {
  const cardOn = Boolean(payMore.card && publishableKey);
  const bankOn = Boolean(payMore.bank && bankTransfer);
  const [method, setMethod] = useState<StayChangePayMethod | null>(
    payMore.preferred === "card" && cardOn
      ? "card"
      : bankOn
        ? "bank"
        : cardOn
          ? "card"
          : null,
  );
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  const [bankError, setBankError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const stripe = useMemo(
    () => (publishableKey ? getStripePromise(publishableKey) : null),
    [publishableKey],
  );
  const startingCard = method === "card" && !clientSecret && !cardError;

  useEffect(() => {
    if (!startingCard) {
      return;
    }
    let cancelled = false;
    void startPayment()
      .catch(() => ({ ok: false as const, message: "We couldn’t start the card payment. Please try again." }))
      .then((result) => {
        if (cancelled) {
          return;
        }
        if (result.ok) {
          setClientSecret(result.clientSecret);
        } else {
          setCardError(result.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [startPayment, startingCard]);

  if (!method) {
    return (
      <p className="stay-change__problem">
        Online payment isn’t available right now. Message us and we’ll arrange the extra.
      </p>
    );
  }

  const options: StripeElementsOptions | null = clientSecret
    ? { clientSecret, appearance: stripeAppearance }
    : null;

  return (
    <div className="booking-payment-shell stay-change__pay">
      {cardOn && bankOn ? (
        <div
          aria-label={t("en", "paymentMethodLabel")}
          className="booking-payment__method-toggle"
          role="group"
        >
          <button
            aria-pressed={method === "bank"}
            className={`booking-payment__method-btn${method === "bank" ? " booking-payment__method-btn--active" : ""}`}
            onClick={() => setMethod("bank")}
            type="button"
          >
            {t("en", "payWithBankTransfer")}
          </button>
          <button
            aria-pressed={method === "card"}
            className={`booking-payment__method-btn${method === "card" ? " booking-payment__method-btn--active" : ""}`}
            onClick={() => {
              setCardError(null);
              setMethod("card");
            }}
            type="button"
          >
            {t("en", "payWithCard")}
          </button>
        </div>
      ) : null}

      <p className="booking-payment-shell__secure">
        {method === "bank" ? t("en", "bankTransferSecureBadge") : t("en", "paymentSecureBadge")}
      </p>
      <p className="booking-payment-shell__trust">
        {method === "bank" ? t("en", "bankTransferTrust") : t("en", "stripeSecureCheckout")}
      </p>
      <p className="booking-payment-shell__legal">
        {t("en", "paymentTrustPolicies")}{" "}
        <Link href="/privacy">{t("en", "paymentPrivacyLink")}</Link>
        {" · "}
        <Link href="/terms">{t("en", "paymentTermsLink")}</Link>
      </p>

      {method === "card" && payMore.card ? (
        <>
          <div className="booking-payment__charge-lines">
            <div>
              <span>Extra for the new stay</span>
              <span>{formatMoney(payMore.difference, currency)}</span>
            </div>
            <div>
              <span>{t("en", "bankChargeLabel")}</span>
              <span>{formatMoney(payMore.card.surcharge, currency)}</span>
            </div>
            <div className="booking-payment__charge-total">
              <strong>{t("en", "depositDue")}</strong>
              <strong>{formatMoney(payMore.card.totalDue, currency)}</strong>
            </div>
          </div>
          {cardError ? (
            <div className="stay-change__card-error">
              <p className="form-message form-message--error" role="alert">
                {cardError}
              </p>
              <button
                className="button button--secondary"
                onClick={() => setCardError(null)}
                type="button"
              >
                {t("en", "tryCardAgain")}
              </button>
            </div>
          ) : !stripe || !options ? (
            <p className="booking-summary__hint" aria-live="polite">
              {t("en", "startingCheckout")}
            </p>
          ) : (
            <Elements key={clientSecret} options={options} stripe={stripe}>
              <CardTopUpForm
                currency={currency}
                onPaid={onCardPaid}
                returnUrl={returnUrl}
                totalDue={payMore.card.totalDue}
              />
            </Elements>
          )}
        </>
      ) : bankTransfer ? (
        <>
          <TransferQr
            amount={payMore.difference}
            bankTransfer={bankTransfer}
            currency={currency}
          />
          {bankError ? (
            <p className="form-message form-message--error" role="alert">
              {bankError}
            </p>
          ) : null}
          <div className="stay-change__actions">
            <button
              className="button button--primary"
              disabled={isSending}
              onClick={async () => {
                setIsSending(true);
                setBankError(null);
                const message = await onBankSent();
                if (message) {
                  setBankError(message);
                  setIsSending(false);
                }
              }}
              type="button"
            >
              {isSending
                ? t("en", "bankTransferWaiting")
                : `I've sent ${formatMoney(payMore.difference, currency)}`}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

function TransferQr({
  amount,
  bankTransfer,
  currency,
}: {
  amount: number;
  bankTransfer: BankTransferDetails;
  currency: PropertyCurrency;
}) {
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!bankTransfer.promptPayId) {
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(buildPromptPayPayload(bankTransfer.promptPayId, amount), {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 280,
    })
      .then((url) => {
        if (!cancelled) {
          setQr(url);
        }
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [amount, bankTransfer.promptPayId]);

  return (
    <>
      <div className="booking-payment__amount-due">
        <span>{t("en", "depositDue")}</span>
        <strong>{formatMoney(amount, currency)}</strong>
      </div>
      {bankTransfer.promptPayId ? (
        <div className="booking-payment__qr">
          {qr ? (
            <Image
              alt={t("en", "promptPayQrAlt")}
              className="booking-payment__qr-image"
              height={280}
              src={qr}
              unoptimized
              width={280}
            />
          ) : (
            <p className="booking-summary__hint" aria-live="polite">
              {t("en", "bankTransferQrLoading")}
            </p>
          )}
          <p className="booking-payment__qr-amount">{formatMoney(amount, currency)}</p>
          <p className="booking-payment__qr-hint">{t("en", "bankTransferExactAmount")}</p>
        </div>
      ) : null}
      {hasBankAccountDetails(bankTransfer) ? (
        <div className="booking-payment__account">
          <p className="booking-payment__account-title">{t("en", "bankTransferAccountTitle")}</p>
          <dl className="booking-payment__account-details">
            <div>
              <dt>{t("en", "bankNameLabel")}</dt>
              <dd>{bankTransfer.bankName}</dd>
            </div>
            <div>
              <dt>{t("en", "accountNameLabel")}</dt>
              <dd>{bankTransfer.accountName}</dd>
            </div>
            <div>
              <dt>{t("en", "accountNumberLabel")}</dt>
              <dd className="booking-payment__account-number">{bankTransfer.accountNumber}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </>
  );
}

export function GuestStayChange({
  bankTransfer,
  chatPath,
  currency,
  current,
  guestName,
  publishableKey,
  returnedPaymentIntent,
  rooms,
  todayIso,
  token,
}: {
  bankTransfer: BankTransferDetails | null;
  chatPath: string;
  currency: PropertyCurrency;
  current: CurrentStay;
  guestName: string;
  publishableKey: string | null;
  returnedPaymentIntent: string | null;
  rooms: RoomChoice[];
  todayIso: string;
  token: string;
}) {
  const formId = useId();
  const [roomId, setRoomId] = useState(current.roomId);
  const [arrival, setArrival] = useState(current.arrivalDate);
  const [departure, setDeparture] = useState(current.departureDate);
  const [calendarFocus, setCalendarFocus] = useState<"arrival" | "departure" | null>(null);
  const [quoted, setQuoted] = useState<{
    key: string;
    quote: GuestStayChangeQuote;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>(
    returnedPaymentIntent ? { step: "finishing" } : { step: "choose" },
  );
  const unchanged =
    roomId === current.roomId &&
    arrival === current.arrivalDate &&
    departure === current.departureDate;
  const selectionKey = `${roomId}|${arrival}|${departure}`;
  const quote = !unchanged && quoted?.key === selectionKey ? quoted.quote : null;
  const isQuoting = !unchanged && !quote;
  const datesReady = Boolean(arrival && departure && departure > arrival);
  const shouldQuote =
    !unchanged && datesReady && phase.step === "choose" && !calendarFocus;
  const selectedRoom = rooms.find((room) => room.id === roomId);
  const selectedRoomName = selectedRoom?.name ?? current.roomName;
  const availabilityUrl = `/api/guest/change-availability?token=${encodeURIComponent(token)}&room=${encodeURIComponent(roomId)}`;
  const quotedTotal = quote?.ok ? quote.newTotal : null;

  const startCardPayment = useCallback(async () => {
    if (quotedTotal === null) {
      return { ok: false as const, message: "Pick your dates again." };
    }
    const result = await submitGuestStayChange(
      token,
      { roomId, arrivalDate: arrival, departureDate: departure },
      quotedTotal,
      "card",
    );
    if (!result.ok) {
      return result;
    }
    if (result.result !== "card") {
      return { ok: false as const, message: "We couldn’t start the card payment. Please try again." };
    }
    return { ok: true as const, clientSecret: result.clientSecret };
  }, [arrival, departure, quotedTotal, roomId, token]);

  async function sendBankTopUp(): Promise<string | null> {
    if (quotedTotal === null) {
      return "Pick your dates again.";
    }
    try {
      const result = await submitGuestStayChange(
        token,
        { roomId, arrivalDate: arrival, departureDate: departure },
        quotedTotal,
        "bank",
      );
      if (!result.ok) {
        return result.message;
      }
      setPhase({ step: "done", kind: "bank-pending", showStay: true });
      return null;
    } catch {
      return "Something went wrong. Your stay is unchanged — please try again.";
    }
  }

  useEffect(() => {
    if (!returnedPaymentIntent) {
      return;
    }
    void finishGuestCardStayChange(token, returnedPaymentIntent).then((result) => {
      window.history.replaceState(null, "", `/booking/change?token=${encodeURIComponent(token)}`);
      if (result.ok) {
        setPhase({ step: "done", kind: "applied", showStay: false });
      } else {
        setSubmitError(result.message);
        setPhase({ step: "choose" });
      }
    });
  }, [returnedPaymentIntent, token]);

  useEffect(() => {
    if (!shouldQuote) {
      return;
    }

    let cancelled = false;
    const key = `${roomId}|${arrival}|${departure}`;
    const timer = window.setTimeout(() => {
      void quoteGuestStayChange(token, {
        roomId,
        arrivalDate: arrival,
        departureDate: departure,
      })
        .catch(
          (): GuestStayChangeQuote => ({
            ok: false,
            message: "We couldn’t check those dates. Please try again.",
          }),
        )
        .then((result) => {
          if (!cancelled) {
            setQuoted({ key, quote: result });
          }
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [arrival, departure, roomId, shouldQuote, token]);

  async function handleSubmit() {
    if (!quote?.ok || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await submitGuestStayChange(
        token,
        { roomId, arrivalDate: arrival, departureDate: departure },
        quote.newTotal,
      );
      if (!result.ok) {
        setSubmitError(result.message);
        const fresh = await quoteGuestStayChange(token, {
          roomId,
          arrivalDate: arrival,
          departureDate: departure,
        });
        setQuoted({ key: selectionKey, quote: fresh });
      } else if (result.result !== "card") {
        setPhase({ step: "done", kind: result.result, showStay: true });
      }
    } catch {
      setSubmitError("Something went wrong. Your stay is unchanged — please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCardPaid(paymentIntentId: string) {
    setPhase({ step: "finishing" });
    const result = await finishGuestCardStayChange(token, paymentIntentId);
    if (result.ok) {
      setPhase({ step: "done", kind: "applied", showStay: true });
    } else {
      setSubmitError(result.message);
      setPhase({ step: "choose" });
    }
  }

  if (phase.step === "finishing") {
    return (
      <div className="stay-change__panel" aria-live="polite">
        <h1>Updating your stay…</h1>
        <p className="stay-change__now">Confirming your payment. This takes a few seconds.</p>
      </div>
    );
  }

  if (phase.step === "done") {
    const newStay = `${selectedRoomName} · ${formatRange(arrival, departure)} · ${nightsLabel(countNights(arrival, departure))}`;
    return (
      <div className="stay-change__panel stay-change__panel--done" aria-live="polite">
        {phase.kind === "applied" ? (
          <>
            <h1>Your stay is updated.</h1>
            {phase.showStay ? <p className="stay-change__now">{newStay}</p> : null}
            <p>We’ve let the guesthouse know. See you soon, {guestName}.</p>
          </>
        ) : (
          <>
            <h1>Thanks — we’re checking your transfer.</h1>
            <p className="stay-change__now">{newStay}</p>
            <p>Your stay moves to these dates once we see the payment. We’ll email you.</p>
          </>
        )}
        <Link className="button button--secondary" href={chatPath}>
          Message us
        </Link>
      </div>
    );
  }

  const roomLegendId = `${formId}-room`;
  const datesLegendId = `${formId}-dates`;

  return (
    <div className="stay-change__panel">
      <header className="stay-change__intro">
        <h1>Change your stay</h1>
        <p className="stay-change__now">
          Now: {current.roomName} · {formatRange(current.arrivalDate, current.departureDate)} ·{" "}
          {nightsLabel(current.nights)}
          {current.paidAmount ? ` · ${formatMoney(current.paidAmount, currency)} paid` : ""}
        </p>
      </header>

      <fieldset aria-labelledby={roomLegendId} className="stay-change__step">
        <h2 className="stay-change__step-title" id={roomLegendId}>
          1. Pick a room
        </h2>
        <div className="stay-change__rooms">
          {rooms.map((room) => (
            <label
              className={`stay-change__room${room.id === roomId ? " stay-change__room--selected" : ""}`}
              key={room.id}
            >
              <input
                checked={room.id === roomId}
                name="room"
                onChange={() => {
                  setRoomId(room.id);
                  setSubmitError(null);
                }}
                type="radio"
                value={room.id}
              />
              <span className="stay-change__room-name">{room.name}</span>
              <span className="stay-change__room-meta">
                {room.id === current.roomId ? "Your room now" : room.sleeps}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset aria-labelledby={datesLegendId} className="stay-change__step">
        <h2 className="stay-change__step-title" id={datesLegendId}>
          2. Pick your dates
        </h2>
        <p className="stay-change__hint">Grey dates are taken for this room.</p>
        <div className="stay-change__dates">
          <button
            aria-haspopup="dialog"
            className="stay-change__date"
            id={`${formId}-arrival`}
            onClick={() => setCalendarFocus("arrival")}
            type="button"
          >
            <span className="stay-change__date-label">Check in</span>
            <span className="stay-change__date-value">{formatDay(arrival)}</span>
          </button>
          <button
            aria-haspopup="dialog"
            className="stay-change__date"
            id={`${formId}-departure`}
            onClick={() => setCalendarFocus("departure")}
            type="button"
          >
            <span className="stay-change__date-label">Check out</span>
            <span className="stay-change__date-value">{formatDay(departure)}</span>
          </button>
        </div>
      </fieldset>

      <div aria-live="polite" className="stay-change__result">
        {unchanged ? (
          <p className="stay-change__hint">Pick a new room or new dates to see the price.</p>
        ) : !datesReady ? (
          <p className="stay-change__hint">Pick check-out to see the price.</p>
        ) : isQuoting || !quote ? (
          <p className="stay-change__hint">Checking {selectedRoomName}…</p>
        ) : !quote.ok ? (
          <p className="stay-change__problem">{quote.message}</p>
        ) : (
          <div className="stay-change__offer">
            <p className="stay-change__new">
              New: {selectedRoomName} · {formatRange(arrival, departure)} ·{" "}
              {nightsLabel(quote.nights)}
            </p>
            {quote.payMore ? (
              <>
                <p className="stay-change__money">
                  This stay costs {formatMoney(quote.payMore.difference, currency)} more.
                  Pay by bank transfer or card.
                </p>
                <PayMorePanel
                  bankTransfer={bankTransfer}
                  currency={currency}
                  key={selectionKey}
                  onBankSent={sendBankTopUp}
                  onCardPaid={(id) => void handleCardPaid(id)}
                  payMore={quote.payMore}
                  publishableKey={publishableKey}
                  returnUrl={`${typeof window === "undefined" ? "" : window.location.origin}/booking/change?token=${encodeURIComponent(token)}`}
                  startPayment={startCardPayment}
                />
              </>
            ) : (
              <>
                <p className="stay-change__money">{quote.sentence}</p>
                {submitError ? (
                  <p className="form-message form-message--error" role="alert">
                    {submitError}
                  </p>
                ) : null}
                <button
                  className="button button--primary stay-change__submit"
                  disabled={isSubmitting}
                  onClick={() => void handleSubmit()}
                  type="button"
                >
                  {isSubmitting ? "One moment…" : quote.action}
                </button>
              </>
            )}
          </div>
        )}
        {submitError && (unchanged || !quote?.ok) ? (
          <p className="form-message form-message--error" role="alert">
            {submitError}
          </p>
        ) : null}
      </div>

      <p className="stay-change__help">
        Need something else? <Link href={chatPath}>Message us</Link>.
      </p>

      {calendarFocus ? (
        <GuestStayCalendar
          arrival={arrival}
          availabilityUrl={availabilityUrl}
          blockFullRanges
          departure={departure}
          focus={calendarFocus}
          fullHint={`Grey dates are taken for ${selectedRoomName}.`}
          key={availabilityUrl}
          onChange={({ arrival: nextArrival, departure: nextDeparture }) => {
            setArrival(nextArrival);
            setDeparture(nextDeparture);
            setSubmitError(null);
          }}
          onClose={() => {
            const focusId =
              calendarFocus === "departure" ? `${formId}-departure` : `${formId}-arrival`;
            setCalendarFocus(null);
            queueMicrotask(() => document.getElementById(focusId)?.focus());
          }}
          todayIso={todayIso}
        />
      ) : null}
    </div>
  );
}
