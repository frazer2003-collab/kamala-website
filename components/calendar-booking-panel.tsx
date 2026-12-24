"use client";
import { StaffBusyEffect, StaffFormBusyBridge } from "@/components/staff-busy";
import { BookingSourceField } from "@/components/booking-source-field";
import { CalendarRangeFields } from "@/components/calendar-range-fields";
import "@/app/calendar-cancel-reason.css";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";
import {
  cancelConfirmedBooking,
  updateConfirmedBooking,
  type UpdateConfirmedBookingState,
} from "@/app/actions";
import {
  formatBookingSource,
  isOtaBookingSource,
  type BookingSource,
} from "@/lib/booking-source";
import type { PropertyCurrency } from "@/lib/currency";
import { formatMoneySuffix } from "@/lib/currency";
import { formatBedSetupCode, type BedSetup } from "@/lib/bed-setup";
import type { PaymentCollectedVia } from "@/lib/payment-collected";
import type { StayEndReason } from "@/lib/stay-end-reason";
import { staffCapacityErrorMessage } from "@/lib/booking-overbook";
import {
  calculateStayQuote,
  type RoomPromotionRate,
} from "@/lib/pricing";
import type { RoomUnit, UnitOccupancy } from "@/lib/room-units";
import {
  getAssignableUnitsForStay,
  getFreeDoorOptionsForAssign,
  getPrimaryRoomIdForUnit,
  getRoomUnitById,
} from "@/lib/room-units";

type BedCode = "" | "TWN" | "DBL";

function bedCodeFromSetup(setup: BedSetup | null | undefined): BedCode {
  return setup ? (formatBedSetupCode(setup) as BedCode) : "";
}

const WALK_IN_EMAIL_PLACEHOLDER = "walk-in@kamala.local";

const idleUpdateState: UpdateConfirmedBookingState = { status: "idle" };

type CalendarBookingPanelProps = {
  bookingKey: string;
  databaseId: string;
  monthKey: string;
  fromIso?: string;
  toIso?: string;
  canManage: boolean;
  /** Confirmed stays only — awaiting reservations are declined from the inbox. */
  canCancelStay?: boolean;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  arrivalDate: string;
  departureDate: string;
  note: string;
  staffNote: string;
  roomId: string;
  rooms: Array<{ id: string; name: string; rate: number }>;
  roomUnitId: string | null;
  roomUnits: RoomUnit[];
  occupancies: UnitOccupancy[];
  depositPaid: boolean;
  /** Amount already collected. Falls back to the stay total when unset. */
  depositAmount?: number;
  /** Card payment that Stripe can refund. Bank transfers have no payment intent. */
  paidByCard?: boolean;
  /** Cash, Thai bank, or Stripe when staff marked Paid. */
  paymentCollectedVia?: PaymentCollectedVia | null;
  bookingSource: BookingSource | null;
  bedSetup?: BedSetup | null;
  estimatedTotal: number;
  currency: PropertyCurrency;
  promotions: RoomPromotionRate[];
  rateOverrides: Record<string, number>;
  formError?: string | null;
  returnTo?: string;
};

function formatStayDates(arrival: string, departure: string) {
  const formatter = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  });
  const start = formatter.format(new Date(`${arrival}T00:00:00`));
  const end = formatter.format(new Date(`${departure}T00:00:00`));
  return `${start} – ${end}`;
}

export function CalendarBookingPanel({
  bookingKey,
  databaseId,
  monthKey,
  fromIso,
  toIso,
  canManage,
  canCancelStay = true,
  guestName,
  guestEmail,
  guestPhone,
  arrivalDate,
  departureDate,
  note,
  staffNote,
  roomId,
  rooms,
  roomUnitId,
  roomUnits,
  occupancies,
  depositPaid,
  depositAmount = 0,
  paidByCard = false,
  paymentCollectedVia = null,
  bookingSource,
  bedSetup = null,
  estimatedTotal,
  currency,
  promotions,
  rateOverrides,
  formError,
  returnTo,
}: CalendarBookingPanelProps) {
  const initialEmail = guestEmail === WALK_IN_EMAIL_PLACEHOLDER ? "" : guestEmail;
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState<StayEndReason>("cancellation");
  /** Locked by which action was opened — never a free checkbox. */
  const [refundWithCancel, setRefundWithCancel] = useState(false);
  const refundAmount = depositAmount > 0 ? depositAmount : estimatedTotal;
  const refundLabel =
    refundAmount > 0 ? formatMoneySuffix(refundAmount, currency) : "";
  const savedOta = isOtaBookingSource(bookingSource);
  const otaLabel = savedOta ? formatBookingSource(bookingSource) : "";
  const canOfferRefund =
    depositPaid &&
    refundAmount > 0 &&
    paymentCollectedVia !== "cash" &&
    !savedOta;
  const [fields, setFields] = useState({
    guestName,
    guestEmail: initialEmail,
    guestPhone,
    arrivalDate,
    departureDate,
    staffNote,
    roomId,
    roomUnitId: roomUnitId ?? "",
    estimatedTotal: String(estimatedTotal),
    bookingSource: bookingSource ?? "walk-in",
    bedSetup: bedCodeFromSetup(bedSetup),
    depositPaid,
    paymentCollectedVia: paymentCollectedVia ?? "",
  });
  const fieldIsOta = isOtaBookingSource(fields.bookingSource);

  useEffect(() => {
    setConfirmCancel(false);
    setCancelReason("cancellation");
    setRefundWithCancel(false);
    setFields({
      guestName,
      guestEmail: guestEmail === WALK_IN_EMAIL_PLACEHOLDER ? "" : guestEmail,
      guestPhone,
      arrivalDate,
      departureDate,
      staffNote,
      roomId,
      roomUnitId: roomUnitId ?? "",
      estimatedTotal: String(estimatedTotal),
      bookingSource: bookingSource ?? "walk-in",
      bedSetup: bedCodeFromSetup(bedSetup),
      depositPaid,
      paymentCollectedVia: paymentCollectedVia ?? "",
    });
  }, [
    bookingKey,
    guestName,
    guestEmail,
    guestPhone,
    arrivalDate,
    departureDate,
    staffNote,
    roomId,
    roomUnitId,
    estimatedTotal,
    bookingSource,
    bedSetup,
    depositPaid,
    paymentCollectedVia,
  ]);

  const router = useRouter();
  const saveAction = useMemo(
    () => updateConfirmedBooking.bind(null, databaseId),
    [databaseId],
  );
  const [saveState, formAction, savePending] = useActionState(
    saveAction,
    idleUpdateState,
  );
  const redirecting =
    saveState.status === "redirect" && Boolean(saveState.redirectTo);
  const saveBusy = savePending || redirecting;

  useEffect(() => {
    if (saveState.status === "redirect" && saveState.redirectTo) {
      router.replace(saveState.redirectTo);
    }
  }, [router, saveState]);

  const cancelAction = useMemo(
    () => cancelConfirmedBooking.bind(null, databaseId, monthKey),
    [databaseId, monthKey],
  );

  const roomShortNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const room of rooms) {
      map.set(room.id, room.name);
    }
    return map;
  }, [rooms]);

  // Parked / swap: list every free door (with type). Same-type list alone
  // blocked Superior ↔ Family GF after both stays were cleared to No #.
  const doorOptions = useMemo(() => {
    const freeAny = getFreeDoorOptionsForAssign({
      units: roomUnits,
      arrivalDate: fields.arrivalDate,
      departureDate: fields.departureDate,
      excludeId: databaseId || undefined,
      occupancies,
      roomShortNameById,
    });
    const current = getRoomUnitById(roomUnits, fields.roomUnitId);
    if (current && !freeAny.some((option) => option.unit.id === current.id)) {
      const primaryId = getPrimaryRoomIdForUnit(current);
      const typeLabel =
        (primaryId && roomShortNameById.get(primaryId)) || primaryId || "";
      return [
        {
          unit: current,
          label: typeLabel ? `#${current.number} ${typeLabel}` : `#${current.number}`,
        },
        ...freeAny,
      ];
    }
    // Prefer same-type doors first when already assigned, but keep others for swap.
    if (fields.roomUnitId) {
      const sameTypeIds = new Set(
        getAssignableUnitsForStay({
          units: roomUnits,
          roomId: fields.roomId,
          arrivalDate: fields.arrivalDate,
          departureDate: fields.departureDate,
          excludeId: databaseId || undefined,
          occupancies,
        }).map((unit) => unit.id),
      );
      return [
        ...freeAny.filter((option) => sameTypeIds.has(option.unit.id)),
        ...freeAny.filter((option) => !sameTypeIds.has(option.unit.id)),
      ];
    }
    return freeAny;
  }, [
    databaseId,
    fields.arrivalDate,
    fields.departureDate,
    fields.roomId,
    fields.roomUnitId,
    occupancies,
    roomShortNameById,
    roomUnits,
  ]);

  const selectedRoom = rooms.find((room) => room.id === fields.roomId);
  const quote = useMemo(() => {
    if (!selectedRoom) {
      return null;
    }
    return calculateStayQuote({
      roomId: selectedRoom.id,
      baseRate: selectedRoom.rate,
      arrival: fields.arrivalDate,
      departure: fields.departureDate,
      promotions,
      rateOverrides: new Map(Object.entries(rateOverrides)),
    });
  }, [
    fields.arrivalDate,
    fields.departureDate,
    promotions,
    rateOverrides,
    selectedRoom,
  ]);

  const quoteLabel =
    quote && quote.nights > 0
      ? `${formatMoneySuffix(quote.total, currency)} · ${quote.nights} night${quote.nights === 1 ? "" : "s"}`
      : null;

  const stayTotalHelpId = `calendar-stay-total-help-${bookingKey}`;
  const emailHelpId = `calendar-guest-email-help-${bookingKey}`;
  const actionError =
    saveState.status === "error" ? staffCapacityErrorMessage(saveState.error) : null;
  const displayError = actionError || formError;
  const formErrorId = displayError
    ? `calendar-booking-error-${bookingKey}`
    : undefined;

  return (
    <>
      {displayError ? (
        <p className="form-message form-message--error" id={formErrorId} role="alert">
          {displayError}
        </p>
      ) : null}
      <form action={formAction} className="calendar-manage-form">
        <StaffFormBusyBridge message="Saving changes…" />
        <StaffBusyEffect active={redirecting} message="Updating calendar…" />
        <CalendarRangeFields
          fromIso={fromIso}
          monthKey={monthKey}
          returnTo={returnTo}
          toIso={toIso}
        />
        <div className="field-pair">
          <label htmlFor={`calendar-room-type-${bookingKey}`}>Room type</label>
          <select
            disabled={!canManage}
            id={`calendar-room-type-${bookingKey}`}
            name="room-id"
            onChange={(event) =>
              setFields((current) => ({
                ...current,
                roomId: event.target.value,
                roomUnitId: "",
              }))
            }
            value={fields.roomId}
          >
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
          <span className="field-help">
            Room number clears when the type changes — pick a door for the new
            type before saving if you want one assigned. Stay total stays as
            entered unless you change or clear it.
          </span>
        </div>
        <div className="field-pair">
          <label htmlFor={`calendar-room-unit-${bookingKey}`}>Room number</label>
          <select
            disabled={!canManage || saveBusy}
            id={`calendar-room-unit-${bookingKey}`}
            name="room-unit-id"
            onChange={(event) => {
              const nextUnitId = event.target.value;
              const unit = getRoomUnitById(roomUnits, nextUnitId);
              const nextRoomId = unit
                ? getPrimaryRoomIdForUnit(unit) || fields.roomId
                : fields.roomId;
              setFields((current) => ({
                ...current,
                roomUnitId: nextUnitId,
                // Door picks the type so park-and-swap can cross Superior / Family GF.
                roomId: nextUnitId && unit ? nextRoomId : current.roomId,
              }));
            }}
            value={fields.roomUnitId}
          >
            <option value="">Unassigned, hold for a swap</option>
            {doorOptions.map(({ unit, label }) => (
              <option key={unit.id} value={unit.id}>
                {label}
              </option>
            ))}
          </select>
          <span className="field-help">
            Clearing the number parks the stay on No # so you can swap doors —
            every free door is listed, including other room types. The night
            stays sold.
          </span>
        </div>
        <div className="field-pair">
          <label htmlFor={`calendar-arrival-${bookingKey}`}>Arrival</label>
          <input
            disabled={!canManage}
            id={`calendar-arrival-${bookingKey}`}
            name="arrival"
            onChange={(event) =>
              setFields((current) => ({ ...current, arrivalDate: event.target.value }))
            }
            required
            type="date"
            value={fields.arrivalDate}
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`calendar-departure-${bookingKey}`}>Departure</label>
          <input
            disabled={!canManage}
            id={`calendar-departure-${bookingKey}`}
            name="departure"
            onChange={(event) =>
              setFields((current) => ({ ...current, departureDate: event.target.value }))
            }
            required
            type="date"
            value={fields.departureDate}
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`calendar-stay-total-${bookingKey}`}>
            Stay total ({currency.toUpperCase()})
          </label>
          <input
            aria-describedby={[stayTotalHelpId, formErrorId].filter(Boolean).join(" ") || undefined}
            disabled={!canManage}
            id={`calendar-stay-total-${bookingKey}`}
            inputMode="decimal"
            min={0}
            name="custom-total"
            onChange={(event) =>
              setFields((current) => ({
                ...current,
                estimatedTotal: event.target.value,
              }))
            }
            placeholder={quote ? String(quote.total) : undefined}
            step="any"
            type="number"
            value={fields.estimatedTotal}
          />
          <span className="field-help" id={stayTotalHelpId}>
            {quoteLabel ? (
              <>
                Usual rate for these dates: <strong>{quoteLabel}</strong>.{" "}
              </>
            ) : null}
            Leave blank to use that usual rate. Zero is allowed. Changing dates does
            not change the saved total unless you edit or clear this field.
          </span>
          {canManage && quote && quote.nights > 0 ? (
            <button
              className="button button--quiet"
              onClick={() =>
                setFields((current) => ({
                  ...current,
                  estimatedTotal: String(quote.total),
                }))
              }
              type="button"
            >
              Use usual rate
            </button>
          ) : null}
        </div>
        <div className="calendar-ops-row">
          <div className="field-pair">
            <label htmlFor={`calendar-bed-setup-${bookingKey}`}>Bed</label>
            <select
              disabled={!canManage}
              id={`calendar-bed-setup-${bookingKey}`}
              name="bed-setup"
              onChange={(event) =>
                setFields((current) => ({
                  ...current,
                  bedSetup: (event.target.value === "TWN" ||
                  event.target.value === "DBL"
                    ? event.target.value
                    : "") as BedCode,
                }))
              }
              required
              value={fields.bedSetup}
            >
              <option disabled value="">
                TWN or DBL
              </option>
              <option value="TWN">TWN — twin</option>
              <option value="DBL">DBL — double / king</option>
            </select>
          </div>
          <BookingSourceField
            disabled={!canManage}
            id={`calendar-booking-source-${bookingKey}`}
            onChange={(value) =>
              setFields((current) => ({
                ...current,
                bookingSource: value,
                paymentCollectedVia: isOtaBookingSource(value)
                  ? ""
                  : current.paymentCollectedVia,
              }))
            }
            value={fields.bookingSource}
          />
        </div>
        <div className="field-pair field-pair--check">
            {paidByCard ? (
              <input name="deposit-paid" type="hidden" value="1" />
            ) : null}
            <label htmlFor={`calendar-deposit-paid-${bookingKey}`}>
              <input
                checked={fields.depositPaid}
                disabled={!canManage || paidByCard}
                id={`calendar-deposit-paid-${bookingKey}`}
                name={paidByCard ? undefined : "deposit-paid"}
                onChange={(event) =>
                  setFields((current) => ({
                    ...current,
                    depositPaid: event.target.checked,
                    paymentCollectedVia: event.target.checked
                      ? current.paymentCollectedVia
                      : "",
                  }))
                }
                type="checkbox"
                value="1"
              />
              Paid
            </label>
            {paidByCard ? (
              <span className="field-help">Paid by card — Stripe keeps the record.</span>
            ) : fieldIsOta && fields.depositPaid ? (
              <span className="field-help">
                {formatBookingSource(fields.bookingSource)} stays are always
                card — no Cash / Thai bank / Stripe needed.
              </span>
            ) : fields.depositPaid ? (
              <fieldset className="payment-collected-via">
                <legend className="sr-only">How was payment collected?</legend>
                <label>
                  <input
                    checked={fields.paymentCollectedVia === "cash"}
                    disabled={!canManage}
                    name="payment-collected-via"
                    onChange={() =>
                      setFields((current) => ({
                        ...current,
                        paymentCollectedVia: "cash",
                      }))
                    }
                    required
                    type="radio"
                    value="cash"
                  />
                  Cash
                </label>
                <label>
                  <input
                    checked={fields.paymentCollectedVia === "thai_bank"}
                    disabled={!canManage}
                    name="payment-collected-via"
                    onChange={() =>
                      setFields((current) => ({
                        ...current,
                        paymentCollectedVia: "thai_bank",
                      }))
                    }
                    required
                    type="radio"
                    value="thai_bank"
                  />
                  Thai bank
                </label>
                <label>
                  <input
                    checked={fields.paymentCollectedVia === "stripe"}
                    disabled={!canManage}
                    name="payment-collected-via"
                    onChange={() =>
                      setFields((current) => ({
                        ...current,
                        paymentCollectedVia: "stripe",
                      }))
                    }
                    required
                    type="radio"
                    value="stripe"
                  />
                  Stripe
                </label>
              </fieldset>
            ) : (
              <span className="field-help">
                Unpaid still keeps the room booked — it only reminds staff to
                collect at check-in. Mark Paid when money is received, then
                choose Cash, Thai bank, or Stripe.
              </span>
            )}
        </div>
        <div className="field-pair field-pair--wide">
          <label htmlFor={`calendar-guest-name-${bookingKey}`}>Guest</label>
          <input
            autoComplete="name"
            disabled={!canManage}
            id={`calendar-guest-name-${bookingKey}`}
            name="guest-name"
            onChange={(event) =>
              setFields((current) => ({ ...current, guestName: event.target.value }))
            }
            required
            type="text"
            value={fields.guestName}
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`calendar-guest-phone-${bookingKey}`}>Phone</label>
          <input
            autoComplete="tel"
            disabled={!canManage}
            id={`calendar-guest-phone-${bookingKey}`}
            inputMode="tel"
            name="guest-phone"
            onChange={(event) =>
              setFields((current) => ({ ...current, guestPhone: event.target.value }))
            }
            type="tel"
            value={fields.guestPhone}
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`calendar-guest-email-${bookingKey}`}>Email</label>
          <input
            aria-describedby={emailHelpId}
            autoComplete="email"
            disabled={!canManage}
            id={`calendar-guest-email-${bookingKey}`}
            name="guest-email"
            onChange={(event) =>
              setFields((current) => ({ ...current, guestEmail: event.target.value }))
            }
            type="email"
            value={fields.guestEmail}
          />
          <span className="field-help" id={emailHelpId}>
            Leave blank if the guest has no email. Saving a real email unlocks
            Conversation on this stay.
          </span>
        </div>
        <div className="field-pair field-pair--wide guest-note">
          <span>Guest note</span>
          <p>{note || "No guest note added."}</p>
        </div>
        <div className="field-pair field-pair--wide">
          <label htmlFor={`calendar-staff-note-${bookingKey}`}>Note</label>
          <textarea
            disabled={!canManage || saveBusy}
            id={`calendar-staff-note-${bookingKey}`}
            name="staff-note"
            onChange={(event) =>
              setFields((current) => ({ ...current, staffNote: event.target.value }))
            }
            placeholder="Arrival instructions, payment notes, or internal reminders."
            rows={3}
            value={fields.staffNote}
          />
        </div>
        <button
          aria-busy={saveBusy || undefined}
          className="button button--primary"
          disabled={!canManage || saveBusy}
          type="submit"
        >
          {redirecting
            ? returnTo
              ? "Saving…"
              : "Updating calendar…"
            : savePending
              ? "Saving…"
              : "Save changes"}
        </button>
      </form>

      {canCancelStay ? (
        confirmCancel ? (
          <div className="calendar-cancel-confirm">
            <p className="calendar-cancel-confirm__summary">
              {refundWithCancel ? (
                paidByCard ? (
                  <>
                    Cancel and refund{" "}
                    <strong>{fields.guestName || guestName}</strong> for{" "}
                    <strong>
                      {formatStayDates(
                        fields.arrivalDate || arrivalDate,
                        fields.departureDate || departureDate,
                      )}
                    </strong>
                    . The stay leaves the calendar and Stripe refunds{" "}
                    {refundLabel || "the stay"} now (the 6% bank charge stays with
                    the guesthouse).
                  </>
                ) : (
                  <>
                    Cancel and refund{" "}
                    <strong>{fields.guestName || guestName}</strong> for{" "}
                    <strong>
                      {formatStayDates(
                        fields.arrivalDate || arrivalDate,
                        fields.departureDate || departureDate,
                      )}
                    </strong>
                    . The stay leaves the calendar, staff are emailed, and
                    Transfers opens so the owner can start the{" "}
                    {refundLabel || "Thai bank / QR"} refund.
                  </>
                )
              ) : depositPaid ? (
                savedOta ? (
                  <>
                    Cancel{" "}
                    <strong>{fields.guestName || guestName}</strong> for{" "}
                    <strong>
                      {formatStayDates(
                        fields.arrivalDate || arrivalDate,
                        fields.departureDate || departureDate,
                      )}
                    </strong>
                    . The stay leaves the calendar. {otaLabel} refunds the guest,
                    so nothing is sent to Transfers.
                  </>
                ) : paymentCollectedVia === "cash" ? (
                  <>
                    Cancel{" "}
                    <strong>{fields.guestName || guestName}</strong> for{" "}
                    <strong>
                      {formatStayDates(
                        fields.arrivalDate || arrivalDate,
                        fields.departureDate || departureDate,
                      )}
                    </strong>
                    . Cash stays leave the calendar with no Transfers handoff —
                    refund the guest in cash if needed.
                  </>
                ) : (
                  <>
                    Cancel{" "}
                    <strong>{fields.guestName || guestName}</strong> for{" "}
                    <strong>
                      {formatStayDates(
                        fields.arrivalDate || arrivalDate,
                        fields.departureDate || departureDate,
                      )}
                    </strong>
                    . The stay leaves the calendar, then Transfers opens so the
                    owner can refund later (no automatic Stripe refund, no waiting
                    email).
                  </>
                )
              ) : (
                <>
                  Remove <strong>{fields.guestName || guestName}</strong> for{" "}
                  <strong>
                    {formatStayDates(
                      fields.arrivalDate || arrivalDate,
                      fields.departureDate || departureDate,
                    )}
                  </strong>
                  ? This unpaid stay is deleted from the system so you can book
                  again cleanly — it will not stay in cancelled history.
                </>
              )}
            </p>
            <form action={cancelAction} className="calendar-cancel-confirm__form">
              <StaffFormBusyBridge />
              <CalendarRangeFields
                fromIso={fromIso}
                monthKey={monthKey}
                returnTo={returnTo}
                toIso={toIso}
              />
              {refundWithCancel ? (
                <input name="refund-payment" type="hidden" value="1" />
              ) : null}
              {depositPaid ? (
                <fieldset className="calendar-cancel-reason">
                  <legend>What happened?</legend>
                  <label className="calendar-cancel-reason__option">
                    <input
                      checked={cancelReason === "cancellation"}
                      disabled={!canManage}
                      name="stay-end-reason"
                      onChange={() => setCancelReason("cancellation")}
                      type="radio"
                      value="cancellation"
                    />
                    <span>
                      <strong>Cancellation</strong>
                      <span>Guest or staff cancelled before or during the stay.</span>
                    </span>
                  </label>
                  <label className="calendar-cancel-reason__option">
                    <input
                      checked={cancelReason === "no-show"}
                      disabled={!canManage}
                      name="stay-end-reason"
                      onChange={() => setCancelReason("no-show")}
                      type="radio"
                      value="no-show"
                    />
                    <span>
                      <strong>No-show</strong>
                      <span>Guest did not arrive and the room was not used.</span>
                    </span>
                  </label>
                </fieldset>
              ) : null}
              <div className="calendar-cancel-confirm__actions">
                <button className="button button--danger" disabled={!canManage} type="submit">
                  {refundWithCancel
                    ? paidByCard
                      ? "Confirm cancel & Stripe refund"
                      : "Cancel and go to Transfers"
                    : depositPaid
                      ? paymentCollectedVia === "cash" || savedOta
                        ? "Confirm cancel"
                        : "Cancel and go to Transfers"
                      : "Delete unpaid stay"}
                </button>
                <button
                  className="button button--secondary"
                  disabled={!canManage}
                  onClick={() => {
                    setConfirmCancel(false);
                    setCancelReason("cancellation");
                    setRefundWithCancel(false);
                  }}
                  type="button"
                >
                  Keep stay
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="detail-actions detail-actions--cancel">
            <button
              className="button button--secondary"
              disabled={!canManage}
              onClick={() => {
                setRefundWithCancel(false);
                setCancelReason("cancellation");
                setConfirmCancel(true);
              }}
              type="button"
            >
              Cancel
            </button>
            {canOfferRefund ? (
              <button
                className="button button--danger"
                disabled={!canManage}
                onClick={() => {
                  setRefundWithCancel(true);
                  setCancelReason("cancellation");
                  setConfirmCancel(true);
                }}
                type="button"
              >
                Cancel &amp; refund
              </button>
            ) : null}
          </div>
        )
      ) : null}
    </>
  );
}
