"use client";

import { useActionState, useId } from "react";
import { addDiscountCode, type StaffDiscountCodeState } from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";
import type { Room } from "@/lib/content";
import { ALL_ROOMS_PROMOTION_ID } from "@/lib/room-promotion-constants";

const initialState: StaffDiscountCodeState = {};

type StaffDiscountCodeAddFormProps = {
  disabled?: boolean;
  rooms: Room[];
  todayIso: string;
};

export function StaffDiscountCodeAddForm({
  disabled = false,
  rooms,
  todayIso,
}: StaffDiscountCodeAddFormProps) {
  const [state, formAction, pending] = useActionState(addDiscountCode, initialState);
  const codeId = useId();

  return (
    <form action={formAction} className="staff-promotion-form">
      <StaffFormBusyBridge />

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

      <div className="field-pair">
        <label htmlFor={`${codeId}-code`}>Code guests type</label>
        <input
          autoCapitalize="characters"
          autoComplete="off"
          disabled={disabled || pending}
          id={`${codeId}-code`}
          maxLength={20}
          name="code"
          placeholder="WELCOME10"
          required
          spellCheck={false}
          type="text"
        />
        <p className="field-hint">3–20 letters or numbers. Guests enter this at checkout.</p>
      </div>

      <div className="field-pair">
        <label htmlFor={`${codeId}-percent`}>Percent off</label>
        <input
          disabled={disabled || pending}
          id={`${codeId}-percent`}
          max={90}
          min={1}
          name="percent-off"
          required
          type="number"
        />
      </div>

      <div className="field-pair">
        <label htmlFor={`${codeId}-room`}>Applies to</label>
        <select
          defaultValue={ALL_ROOMS_PROMOTION_ID}
          disabled={disabled || pending}
          id={`${codeId}-room`}
          name="room-id"
          required
        >
          <option value={ALL_ROOMS_PROMOTION_ID}>All room types</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name} only
            </option>
          ))}
        </select>
      </div>

      <div className="field-pair">
        <label htmlFor={`${codeId}-valid-until`}>Last valid day (optional)</label>
        <input
          disabled={disabled || pending}
          id={`${codeId}-valid-until`}
          min={todayIso}
          name="valid-until"
          type="date"
        />
        <p className="field-hint">
          Leave blank for no expiry. After this day the code is deleted and cannot be used.
        </p>
      </div>

      <div className="field-pair">
        <label htmlFor={`${codeId}-max-uses`}>Max uses (optional)</label>
        <input
          disabled={disabled || pending}
          id={`${codeId}-max-uses`}
          min={1}
          name="max-uses"
          type="number"
        />
        <p className="field-hint">Leave blank for unlimited uses.</p>
      </div>

      <div className="field-pair">
        <label htmlFor={`${codeId}-label`}>Receipt label (optional)</label>
        <input
          disabled={disabled || pending}
          id={`${codeId}-label`}
          maxLength={48}
          name="label"
          placeholder="Welcome back"
          type="text"
        />
        <p className="field-hint">Shown under the discount on the guest receipt.</p>
      </div>

      <button className="button button--primary" disabled={disabled || pending} type="submit">
        Create code
      </button>
    </form>
  );
}
