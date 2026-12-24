"use client";

import { useActionState } from "react";
import {
  emailStaffReservationSlip,
  type StaffReservationSlipEmailState,
} from "@/app/staff/reservation-slip-actions";
import type { ReservationRowKind } from "@/lib/staff-reservations";

const initialState: StaffReservationSlipEmailState = {};

export function StaffReservationSlipEmailButton({
  kind,
  id,
}: {
  kind: ReservationRowKind;
  id: string;
}) {
  const [state, formAction, pending] = useActionState(
    emailStaffReservationSlip,
    initialState,
  );

  return (
    <form action={formAction} className="reservation-slip__email">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <button
        className="button button--quiet"
        disabled={pending}
        type="submit"
      >
        {pending ? "Sending…" : "Email"}
      </button>
      {state.error ? (
        <p className="form-message form-message--error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-message form-message--success" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
