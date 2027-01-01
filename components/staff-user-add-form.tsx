"use client";

import { useActionState } from "react";
import { addStaffUser, type StaffSettingsState } from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";
import { useStaffLocale } from "@/components/staff-locale";

const initialState: StaffSettingsState = {};

type StaffUserAddFormProps = {
  disabled?: boolean;
};

export function StaffUserAddForm({ disabled = false }: StaffUserAddFormProps) {
  const { t } = useStaffLocale();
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
        <label htmlFor="staff-user-email">{t("users.email")}</label>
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
          {t("common.name")} <span className="field-required">{t("users.optional")}</span>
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
        <label htmlFor="staff-user-password">{t("users.password")}</label>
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
        <legend>{t("users.role")}</legend>
        <label className="staff-settings-access__option">
          <input name="role" type="radio" value="admin" />
          <span>
            <strong>{t("users.admin")}</strong>
            <span>{t("users.adminHint")}</span>
          </span>
        </label>
        <label className="staff-settings-access__option">
          <input defaultChecked name="role" type="radio" value="desk" />
          <span>
            <strong>{t("users.desk")}</strong>
            <span>{t("users.deskHint")}</span>
          </span>
        </label>
        <label className="staff-settings-access__option">
          <input name="role" type="radio" value="housekeeping" />
          <span>
            <strong>{t("users.housekeeping")}</strong>
            <span>{t("users.housekeepingHint")}</span>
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
        <span>{t("users.notify")}</span>
      </label>

      <p className="field-help">{t("users.passwordHelp")}</p>

      <button className="button button--primary" disabled={disabled} type="submit">
        {t("users.add")}
      </button>
    </form>
  );
}
