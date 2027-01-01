"use client";

import { useActionState, useState } from "react";
import {
  updateStaffUser,
  type StaffSettingsState,
} from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";
import { useStaffLocale } from "@/components/staff-locale";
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
  const { t } = useStaffLocale();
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
        {t("common.edit")}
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
        <label htmlFor={`staff-user-email-${emailId}`}>{t("users.email")}</label>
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
          {t("common.name")} <span className="field-required">{t("users.optional")}</span>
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
        <legend>{t("users.role")}</legend>
        <label className="staff-settings-access__option">
          <input
            defaultChecked={role === "admin"}
            name="role"
            type="radio"
            value="admin"
          />
          <span>
            <strong>{t("users.admin")}</strong>
            <span>{t("users.adminHint")}</span>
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
            <strong>{t("users.desk")}</strong>
            <span>{t("users.deskHint")}</span>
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
            <strong>{t("users.housekeeping")}</strong>
            <span>{t("users.housekeepingHint")}</span>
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
          {t("users.newPassword")} <span className="field-required">{t("users.optional")}</span>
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
          {t("users.confirmPassword")}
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
          {t("users.save")}
        </button>
        <button
          className="button button--quiet"
          disabled={disabled}
          onClick={() => setOpen(false)}
          type="button"
        >
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}
