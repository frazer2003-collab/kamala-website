"use client";

import { CalendarBlockPanel } from "@/components/calendar-block-panel";
import { CalendarBookingPanel } from "@/components/calendar-booking-panel";
import { BookingChat } from "@/components/staff-lazy";
import { useStaffLocale } from "@/components/staff-locale";
import type { StaffReservationManageDetail } from "@/lib/staff-reservation-manage-types";
import { isStaffCalendarManageableStay } from "@/lib/staff-calendar-stay";

export function StaffReservationManage({
  detail,
  returnTo,
  formError,
}: {
  detail: StaffReservationManageDetail;
  returnTo: string;
  formError?: string | null;
}) {
  const { t } = useStaffLocale();

  if (detail.kind === "missing") {
    return (
      <p className="form-message form-message--error" role="alert">
        {detail.error}
      </p>
    );
  }

  if (detail.kind === "channel") {
    return (
      <CalendarBlockPanel
        block={detail.block}
        canManage={detail.canManage}
        formError={formError}
        fromIso={detail.fromIso}
        monthKey={detail.monthKey}
        occupancies={detail.occupancies}
        returnTo={returnTo}
        room={detail.rooms.find((room) => room.id === detail.block.roomId)}
        roomUnits={detail.roomUnits}
        rooms={detail.rooms.map((room) => ({ id: room.id, name: room.name }))}
        toIso={detail.toIso}
      />
    );
  }

  const booking = detail.booking;
  const bookingKey = booking.databaseId ?? booking.id;
  const canManageStay =
    detail.canManage && isStaffCalendarManageableStay(booking);

  return (
    <div className="staff-desk__manage">
      {detail.hasMessages && booking.databaseId ? (
        <section
          aria-labelledby="reservation-messages-title"
          className="staff-desk__messages"
        >
          <h3 id="reservation-messages-title">{t("reservations.messages")}</h3>
          <BookingChat
            bookingId={booking.databaseId}
            disabled={!detail.canWrite}
            guestLabel={booking.guest}
            readOnly={booking.status === "declined"}
            showHeading={false}
            variant="staff"
          />
        </section>
      ) : null}

      {booking.databaseId ? (
        <CalendarBookingPanel
          arrivalDate={booking.arrivalDate}
          bedSetup={booking.bedSetup}
          bookingKey={bookingKey}
          bookingSource={booking.bookingSource}
          canCancelStay={detail.canCancelStay}
          canManage={canManageStay}
          currency={detail.currency}
          databaseId={booking.databaseId}
          departureDate={booking.departureDate}
          depositAmount={booking.depositAmount}
          depositPaid={booking.depositPaid}
          estimatedTotal={booking.estimatedTotal}
          formError={formError}
          fromIso={detail.fromIso}
          guestEmail={booking.contact}
          guestName={booking.guest}
          guestPhone={booking.phone}
          monthKey={detail.monthKey}
          note={booking.note}
          occupancies={detail.occupancies}
          paidByCard={Boolean(booking.stripePaymentIntentId)}
          paymentCollectedVia={booking.paymentCollectedVia}
          promotions={detail.promotions}
          rateOverrides={detail.rateOverrides}
          returnTo={returnTo}
          roomId={booking.roomId}
          roomUnitId={booking.roomUnitId}
          roomUnits={detail.roomUnits}
          rooms={detail.rooms.map((room) => ({
            id: room.id,
            name: room.name,
            rate: room.rate,
          }))}
          staffNote={booking.staffNote}
          toIso={detail.toIso}
        />
      ) : (
        <p className="form-message form-message--setup" role="status">
          {t("reservations.manageUnavailable")}
        </p>
      )}

      {!canManageStay && booking.databaseId ? (
        <p className="detail-help">
          {booking.contact.includes("@")
            ? t("reservations.manageReadOnly")
            : t("reservations.managePending")}
        </p>
      ) : null}
    </div>
  );
}
