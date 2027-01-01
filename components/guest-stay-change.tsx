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
import { useGuestLocale } from "@/components/guest-locale-provider";
import { hasBankAccountDetails, type BankTransferDetails } from "@/lib/bank-transfer";
import { formatMoney, type PropertyCurrency } from "@/lib/currency";
import { guestCopy, guestCopyReplace } from "@/lib/guest-site-copy";
import type { StayChangePayMethod } from "@/lib/guest-stay-change";
import { t, type Locale } from "@/lib/i18n";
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

function formatDay(iso: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}

function formatRange(arrival: string, departure: string, locale: Locale) {
  const short = new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en", {
    month: "short",
    day: "numeric",
  });
  return `${short.format(new Date(`${arrival}T00:00:00`))} – ${short.format(new Date(`${departure}T00:00:00`))}`;
}

function nightsLabel(count: number, locale: Locale) {
  return `${count} ${count === 1 ? guestCopy(locale, "nightOne") : guestCopy(locale, "nightMany")}`;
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
  const locale = useGuestLocale();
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
      setError(result.error.message || guestCopy(locale, "stayChangePayFailed"));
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
          {isPaying
            ? guestCopy(locale, "stayChangePaying")
            : guestCopyReplace(locale, "stayChangePayAmount", {
                amount: formatMoney(totalDue, currency),
              })}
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
  const locale = useGuestLocale();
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
      .catch(() => ({
        ok: false as const,
        message: guestCopy(locale, "stayChangeCardStartFailed"),
      }))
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
        {guestCopy(locale, "stayChangeNoOnlinePay")}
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
          aria-label={t(locale, "paymentMethodLabel")}
          className="booking-payment__method-toggle"
          role="group"
        >
          <button
            aria-pressed={method === "bank"}
            className={`booking-payment__method-btn${method === "bank" ? " booking-payment__method-btn--active" : ""}`}
            onClick={() => setMethod("bank")}
            type="button"
          >
            {t(locale, "payWithBankTransfer")}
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
            {t(locale, "payWithCard")}
          </button>
        </div>
      ) : null}

      <p className="booking-payment-shell__secure">
        {method === "bank" ? t(locale, "bankTransferSecureBadge") : t(locale, "paymentSecureBadge")}
      </p>
      <p className="booking-payment-shell__trust">
        {method === "bank" ? t(locale, "bankTransferTrust") : t(locale, "stripeSecureCheckout")}
      </p>
      <p className="booking-payment-shell__legal">
        {t(locale, "paymentTrustPolicies")}{" "}
        <Link href="/privacy">{t(locale, "paymentPrivacyLink")}</Link>
        {" · "}
        <Link href="/terms">{t(locale, "paymentTermsLink")}</Link>
      </p>

      {method === "card" && payMore.card ? (
        <>
          <div className="booking-payment__charge-lines">
            <div>
              <span>{guestCopy(locale, "stayChangeExtra")}</span>
              <span>{formatMoney(payMore.difference, currency)}</span>
            </div>
            <div>
              <span>{t(locale, "bankChargeLabel")}</span>
              <span>{formatMoney(payMore.card.surcharge, currency)}</span>
            </div>
            <div className="booking-payment__charge-total">
              <strong>{t(locale, "depositDue")}</strong>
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
                {t(locale, "tryCardAgain")}
              </button>
            </div>
          ) : !stripe || !options ? (
            <p className="booking-summary__hint" aria-live="polite">
              {t(locale, "startingCheckout")}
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
                ? t(locale, "bankTransferWaiting")
                : guestCopyReplace(locale, "stayChangeSentAmount", {
                    amount: formatMoney(payMore.difference, currency),
                  })}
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
  const locale = useGuestLocale();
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
        <span>{t(locale, "depositDue")}</span>
        <strong>{formatMoney(amount, currency)}</strong>
      </div>
      {bankTransfer.promptPayId ? (
        <div className="booking-payment__qr">
          {qr ? (
            <Image
              alt={t(locale, "promptPayQrAlt")}
              className="booking-payment__qr-image"
              height={280}
              src={qr}
              unoptimized
              width={280}
            />
          ) : (
            <p className="booking-summary__hint" aria-live="polite">
              {t(locale, "bankTransferQrLoading")}
            </p>
          )}
          <p className="booking-payment__qr-amount">{formatMoney(amount, currency)}</p>
          <p className="booking-payment__qr-hint">{t(locale, "bankTransferExactAmount")}</p>
        </div>
      ) : null}
      {hasBankAccountDetails(bankTransfer) ? (
        <div className="booking-payment__account">
          <p className="booking-payment__account-title">{t(locale, "bankTransferAccountTitle")}</p>
          <dl className="booking-payment__account-details">
            <div>
              <dt>{t(locale, "bankNameLabel")}</dt>
              <dd>{bankTransfer.bankName}</dd>
            </div>
            <div>
              <dt>{t(locale, "accountNameLabel")}</dt>
              <dd>{bankTransfer.accountName}</dd>
            </div>
            <div>
              <dt>{t(locale, "accountNumberLabel")}</dt>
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
  const locale = useGuestLocale();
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
  const shouldQuote = !unchanged && phase.step === "choose" && !calendarFocus;
  const selectedRoom = rooms.find((room) => room.id === roomId);
  const selectedRoomName = selectedRoom?.name ?? current.roomName;
  const availabilityUrl = `/api/guest/change-availability?token=${encodeURIComponent(token)}&room=${encodeURIComponent(roomId)}`;
  const quotedTotal = quote?.ok ? quote.newTotal : null;

  const startCardPayment = useCallback(async () => {
    if (quotedTotal === null) {
      return { ok: false as const, message: guestCopy(locale, "stayChangePickDatesAgain") };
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
      return { ok: false as const, message: guestCopy(locale, "stayChangeCardStartFailed") };
    }
    return { ok: true as const, clientSecret: result.clientSecret };
  }, [arrival, departure, locale, quotedTotal, roomId, token]);

  async function sendBankTopUp(): Promise<string | null> {
    if (quotedTotal === null) {
      return guestCopy(locale, "stayChangePickDatesAgain");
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
      return guestCopy(locale, "stayChangeGenericError");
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
            message: guestCopy(locale, "stayChangeQuoteFailed"),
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
  }, [arrival, departure, locale, roomId, shouldQuote, token]);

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
      setSubmitError(guestCopy(locale, "stayChangeGenericError"));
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
        <h1>{guestCopy(locale, "stayChangeUpdating")}</h1>
        <p className="stay-change__now">{guestCopy(locale, "stayChangeConfirming")}</p>
      </div>
    );
  }

  if (phase.step === "done") {
    const newStay = `${selectedRoomName} · ${formatRange(arrival, departure, locale)} · ${nightsLabel(countNights(arrival, departure), locale)}`;
    return (
      <div className="stay-change__panel stay-change__panel--done" aria-live="polite">
        {phase.kind === "applied" ? (
          <>
            <h1>{guestCopy(locale, "stayChangeUpdated")}</h1>
            {phase.showStay ? <p className="stay-change__now">{newStay}</p> : null}
            <p>{guestCopyReplace(locale, "stayChangeUpdatedBody", { name: guestName })}</p>
          </>
        ) : (
          <>
            <h1>{guestCopy(locale, "stayChangeBankPending")}</h1>
            <p className="stay-change__now">{newStay}</p>
            <p>{guestCopy(locale, "stayChangeBankPendingBody")}</p>
          </>
        )}
        <Link className="button button--secondary" href={chatPath}>
          {guestCopy(locale, "messageUs")}
        </Link>
      </div>
    );
  }

  const roomLegendId = `${formId}-room`;
  const datesLegendId = `${formId}-dates`;

  return (
    <div className="stay-change__panel">
      <header className="stay-change__intro">
        <h1>{guestCopy(locale, "stayChangeTitle")}</h1>
        <p className="stay-change__now">
          {guestCopyReplace(locale, "stayChangeNow", {
            stay: `${current.roomName} · ${formatRange(current.arrivalDate, current.departureDate, locale)} · ${nightsLabel(current.nights, locale)}${
              current.paidAmount
                ? ` · ${guestCopyReplace(locale, "stayChangePaid", {
                    amount: formatMoney(current.paidAmount, currency),
                  })}`
                : ""
            }`,
          })}
        </p>
      </header>

      <fieldset aria-labelledby={roomLegendId} className="stay-change__step">
        <h2 className="stay-change__step-title" id={roomLegendId}>
          {guestCopy(locale, "stayChangePickRoom")}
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
                {room.id === current.roomId ? guestCopy(locale, "stayChangeYourRoom") : room.sleeps}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset aria-labelledby={datesLegendId} className="stay-change__step">
        <h2 className="stay-change__step-title" id={datesLegendId}>
          {guestCopy(locale, "stayChangePickDates")}
        </h2>
        <p className="stay-change__hint">{guestCopy(locale, "stayChangeGreyDates")}</p>
        <div className="stay-change__dates">
          <button
            aria-haspopup="dialog"
            className="stay-change__date"
            id={`${formId}-arrival`}
            onClick={() => setCalendarFocus("arrival")}
            type="button"
          >
            <span className="stay-change__date-label">{guestCopy(locale, "checkIn")}</span>
            <span className="stay-change__date-value">{formatDay(arrival, locale)}</span>
          </button>
          <button
            aria-haspopup="dialog"
            className="stay-change__date"
            id={`${formId}-departure`}
            onClick={() => setCalendarFocus("departure")}
            type="button"
          >
            <span className="stay-change__date-label">{guestCopy(locale, "checkOut")}</span>
            <span className="stay-change__date-value">{formatDay(departure, locale)}</span>
          </button>
        </div>
      </fieldset>

      <div aria-live="polite" className="stay-change__result">
        {unchanged ? (
          <p className="stay-change__hint">{guestCopy(locale, "stayChangeNeedChoice")}</p>
        ) : isQuoting || !quote ? (
          <p className="stay-change__hint">
            {guestCopyReplace(locale, "stayChangeChecking", { room: selectedRoomName })}
          </p>
        ) : !quote.ok ? (
          <p className="stay-change__problem">{quote.message}</p>
        ) : (
          <div className="stay-change__offer">
            <p className="stay-change__new">
              {guestCopyReplace(locale, "stayChangeNew", {
                stay: `${selectedRoomName} · ${formatRange(arrival, departure, locale)} · ${nightsLabel(quote.nights, locale)}`,
              })}
            </p>
            {quote.payMore ? (
              <>
                <p className="stay-change__money">
                  {guestCopyReplace(locale, "stayChangePayMore", {
                    amount: formatMoney(quote.payMore.difference, currency),
                  })}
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
                  {isSubmitting ? guestCopy(locale, "stayChangeOneMoment") : quote.action}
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
        {guestCopy(locale, "stayChangeNeedElse")} <Link href={chatPath}>{guestCopy(locale, "messageUs")}</Link>.
      </p>

      {calendarFocus ? (
        <GuestStayCalendar
          arrival={arrival}
          availabilityUrl={availabilityUrl}
          blockFullRanges
          departure={departure}
          focus={calendarFocus}
          fullHint={guestCopyReplace(locale, "stayChangeGreyDatesFor", {
            room: selectedRoomName,
          })}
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
