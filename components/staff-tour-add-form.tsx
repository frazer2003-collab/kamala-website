"use client";
import { StaffFormBusyBridge } from "@/components/staff-busy";

import { useActionState } from "react";
import { addTour, type StaffTourState } from "@/app/staff/auth-actions";
import { useStaffLocale } from "@/components/staff-locale";
import { MAX_TOURS } from "@/lib/tour-catalog";

const initialState: StaffTourState = {};

export function StaffTourAddForm({
  disabled,
  tourCount,
}: {
  disabled: boolean;
  tourCount: number;
}) {
  const { t } = useStaffLocale();
  const [state, formAction, pending] = useActionState(addTour, initialState);
  const atLimit = tourCount >= MAX_TOURS;

  return (
    <div className="staff-tour-add">
      <h2>{t("tours.add")}</h2>
      {atLimit ? (
        <p className="staff-tour-add__limit">
          {t("tours.addLimit").replace("{max}", String(MAX_TOURS))}
        </p>
      ) : (
        <p className="staff-tour-add__hint">
          {t("tours.addHint")}{" "}
          <a href="/tours">{t("tours.view")}</a>
        </p>
      )}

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

      <form action={formAction} className="staff-tour-form staff-tour-form--add">
      <StaffFormBusyBridge />
        <div className="staff-tour-form__grid">
          <div className="field-pair field-pair--wide">
            <label htmlFor="new-tour-title">{t("tours.title")}</label>
            <input
              disabled={disabled || atLimit}
              id="new-tour-title"
              name="title"
              placeholder={t("tours.titlePlaceholder")}
              required
              type="text"
            />
          </div>
          <div className="field-pair">
            <label htmlFor="new-tour-duration">{t("tours.duration")}</label>
            <input
              disabled={disabled || atLimit}
              id="new-tour-duration"
              name="duration-label"
              placeholder={t("tours.durationPlaceholder")}
              type="text"
            />
          </div>
          <div className="field-pair">
            <label htmlFor="new-tour-price">{t("tours.price")}</label>
            <input
              disabled={disabled || atLimit}
              id="new-tour-price"
              name="price-label"
              placeholder={t("tours.pricePlaceholder")}
              type="text"
            />
          </div>
          <div className="field-pair field-pair--wide">
            <label htmlFor="new-tour-summary">{t("tours.summary")}</label>
            <textarea
              disabled={disabled || atLimit}
              id="new-tour-summary"
              name="summary"
              placeholder={t("tours.summaryPlaceholder")}
              required
              rows={3}
            />
          </div>
        </div>
        <button
          className="button button--primary"
          disabled={disabled || atLimit || pending}
          type="submit"
        >
          {pending ? t("tours.adding") : t("tours.add")}
        </button>
      </form>
    </div>
  );
}
