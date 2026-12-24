"use client";

import { useActionState, useState } from "react";
import {
  updateStaffUser,
  type StaffSettingsState,
} from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";
import type { StaffRole } from "@/lib/staff-roles";

const initialState: StaffSettingsState = {};

type StaffUserEditFormProps = {
  disabled?: boolean;
  email: string;
  emailId: string;
  emailNotifications: boolean;
  label: string | null;
  role: StaffRole;
};

export function StaffUserEditForm({
  disabled = false,
  email,
  emailId,
  emailNotifications,
  label,
  role,
}: StaffUserEditFormProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(
    async (prev: StaffSettingsState, formData: FormData) => {
      const next = await updateStaffUser(prev, formData);
      if (next.success) {
        setOpen(false);
      }
      return next;
    },
    initialState,
  );

  if (!open) {
    return (
      <button
        className="button button--quiet"
        disabled={disabled}
        onClick={() => setOpen(true)}
        type="button"
      >
        Edit
      </button>
    );
  }

  return (
    <form action={formAction} className="staff-user-edit-form">
      <StaffFormBusyBridge />
      <input name="email-id" type="hidden" value={emailId} />
      {state.error ? (
        <p className="form-message form-message--error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="field-pair">
        <label htmlFor={`staff-user-email-${emailId}`}>Email address</label>
        <input
          defaultValue={email}
          disabled={disabled}
          id={`staff-user-email-${emailId}`}
          name="email"
          required
          type="email"
        />
      </div>

      <div className="field-pair">
        <label htmlFor={`staff-user-label-${emailId}`}>
          Name <span className="field-required">Optional</span>
        </label>
        <input
          defaultValue={label ?? ""}
          disabled={disabled}
          id={`staff-user-label-${emailId}`}
          name="label"
          type="text"
        />
      </div>

      <fieldset className="staff-settings-access" disabled={disabled}>
        <legend>Role</legend>
        <label className="staff-settings-access__option">
          <input
            defaultChecked={role === "admin"}
            name="role"
            type="radio"
            value="admin"
          />
          <span>
            <strong>Admin</strong>
            <span>Full staff access, including Users.</span>
          </span>
        </label>
        <label className="staff-settings-access__option">
          <input
            defaultChecked={role === "desk"}
            name="role"
            type="radio"
            value="desk"
          />
          <span>
            <strong>Desk</strong>
            <span>Calendar, desk work, and Settings except Users.</span>
          </span>
        </label>
        <label className="staff-settings-access__option">
          <input
            defaultChecked={role === "housekeeping"}
            name="role"
            type="radio"
            value="housekeeping"
          />
          <span>
            <strong>Housekeeping</strong>
            <span>View the calendar. Cannot edit stays or open Settings.</span>
          </span>
        </label>
      </fieldset>

      <input
        name="email-notifications"
        type="hidden"
        value={emailNotifications ? "1" : "0"}
      />

      <div className="field-pair">
        <label htmlFor={`staff-user-password-${emailId}`}>
          New password <span className="field-required">Optional</span>
        </label>
        <input
          autoComplete="new-password"
          disabled={disabled}
          id={`staff-user-password-${emailId}`}
          minLength={8}
          name="password"
          type="password"
        />
      </div>
      <div className="field-pair">
        <label htmlFor={`staff-user-password-confirm-${emailId}`}>
          Confirm new password
        </label>
        <input
          autoComplete="new-password"
          disabled={disabled}
          id={`staff-user-password-confirm-${emailId}`}
          minLength={8}
          name="confirm-password"
          type="password"
        />
      </div>

      <div className="staff-email-password-form__actions">
        <button className="button button--primary" disabled={disabled} type="submit">
          Save user
        </button>
        <button
          className="button button--quiet"
          disabled={disabled}
          onClick={() => setOpen(false)}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
