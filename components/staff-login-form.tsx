"use client";

import { useActionState } from "react";
import { loginStaff, type StaffLoginState } from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";
import { useStaffLocale } from "@/components/staff-locale";

const initialState: StaffLoginState = {};

type StaffLoginFormProps = {
  nextPath: string;
  configured: boolean;
};

export function StaffLoginForm({ nextPath, configured }: StaffLoginFormProps) {
  const { t } = useStaffLocale();
  const [state, formAction] = useActionState(loginStaff, initialState);

  return (
    <form
      action={formAction}
      className="staff-login-form"
      data-busy-message={t("login.signingIn")}
    >
      <StaffFormBusyBridge message={t("login.signingIn")} />
      <input name="next" type="hidden" value={nextPath} />

      {!configured ? (
        <p className="form-message form-message--setup" role="status">
          {t("login.notConfigured")}
        </p>
      ) : null}

      {state.error ? (
        <p className="form-message form-message--error" role="alert">
          {state.error}
        </p>
      ) : null}

      <div className="field-pair">
        <label htmlFor="staff-username">{t("login.username")}</label>
        <input
          autoComplete="username"
          disabled={!configured}
          id="staff-username"
          name="username"
          required
          type="text"
        />
      </div>

      <div className="field-pair">
        <label htmlFor="staff-password">{t("login.password")}</label>
        <input
          autoComplete="current-password"
          disabled={!configured}
          id="staff-password"
          name="password"
          required
          type="password"
        />
      </div>

      <button
        className="button button--primary"
        disabled={!configured}
        type="submit"
      >
        {t("login.submit")}
      </button>
    </form>
  );
}
