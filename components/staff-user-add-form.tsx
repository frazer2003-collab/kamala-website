"use client";

import { useActionState } from "react";
import { addStaffUser, type StaffSettingsState } from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";

const initialState: StaffSettingsState = {};

type StaffUserAddFormProps = {
  disabled?: boolean;
};

export function StaffUserAddForm({ disabled = false }: StaffUserAddFormProps) {
  const [state, formAction] = useActionState(addStaffUser, initialState);

  return (
    <form action={formAction} className="booking-form staff-settings-form">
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
        <label htmlFor="staff-user-email">Email address</label>
        <input
          disabled={disabled}
          id="staff-user-email"
          name="email"
          placeholder="staff@example.com"
          required
          type="email"
        />
      </div>

      <div className="field-pair">
        <label htmlFor="staff-user-label">
          Name <span className="field-required">Optional</span>
        </label>
        <input
          disabled={disabled}
          id="staff-user-label"
          name="label"
          placeholder="Front desk"
          type="text"
        />
      </div>

      <div className="field-pair">
        <label htmlFor="staff-user-password">Password</label>
        <input
          autoComplete="new-password"
          disabled={disabled}
          id="staff-user-password"
          minLength={8}
          name="password"
          required
          type="password"
        />
      </div>

      <fieldset className="staff-settings-access" disabled={disabled}>
        <legend>Role</legend>
        <label className="staff-settings-access__option">
          <input name="role" type="radio" value="admin" />
          <span>
            <strong>Admin</strong>
            <span>Full staff access, including Users.</span>
          </span>
        </label>
        <label className="staff-settings-access__option">
          <input defaultChecked name="role" type="radio" value="desk" />
          <span>
            <strong>Desk</strong>
            <span>Calendar, desk work, and Settings except Users.</span>
          </span>
        </label>
        <label className="staff-settings-access__option">
          <input name="role" type="radio" value="housekeeping" />
          <span>
            <strong>Housekeeping</strong>
            <span>View the calendar. Cannot edit stays or open Settings.</span>
          </span>
        </label>
      </fieldset>

      <label className="staff-user-notify">
        <input
          disabled={disabled}
          name="email-notifications"
          type="checkbox"
          value="1"
        />
        <span>Email notifications</span>
      </label>

      <p className="field-help">
        Each user has their own password (at least 8 characters). Booking emails
        go only to users with Email notifications ticked.
      </p>

      <button className="button button--primary" disabled={disabled} type="submit">
        Add user
      </button>
    </form>
  );
}
