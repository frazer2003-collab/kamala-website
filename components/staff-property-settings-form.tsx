"use client";
import { StaffFormBusyBridge } from "@/components/staff-busy";

import { useActionState } from "react";
import { updatePropertySettings, type StaffSettingsState } from "@/app/staff/auth-actions";
import { useStaffLocale } from "@/components/staff-locale";
import type { PropertySettings } from "@/lib/property-settings";

const initialState: StaffSettingsState = {};

export function StaffPropertySettingsForm({
  settings,
  disabled,
}: {
  settings: PropertySettings;
  disabled: boolean;
}) {
  const { t } = useStaffLocale();
  const [state, formAction, pending] = useActionState(updatePropertySettings, initialState);

  return (
    <form action={formAction} className="staff-settings-form">
      <StaffFormBusyBridge />
      <div className="field-pair">
        <label htmlFor="property-name">{t("settings.propertyName")}</label>
        <input
          defaultValue={settings.propertyName}
          disabled={disabled}
          id="property-name"
          name="property-name"
          required
          type="text"
        />
      </div>
      <div className="field-pair">
        <label htmlFor="property-tagline">{t("settings.tagline")}</label>
        <input
          defaultValue={settings.propertyTagline}
          disabled={disabled}
          id="property-tagline"
          name="property-tagline"
          type="text"
        />
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="address-line">{t("settings.address")}</label>
        <input
          defaultValue={settings.addressLine ?? ""}
          disabled={disabled}
          id="address-line"
          name="address-line"
          type="text"
        />
      </div>
      <div className="field-pair">
        <label htmlFor="contact-email">{t("settings.contactEmail")}</label>
        <input
          defaultValue={settings.contactEmail ?? ""}
          disabled={disabled}
          id="contact-email"
          name="contact-email"
          type="email"
        />
      </div>
      <div className="field-pair">
        <label htmlFor="contact-phone">{t("settings.contactPhone")}</label>
        <input
          defaultValue={settings.contactPhone ?? ""}
          disabled={disabled}
          id="contact-phone"
          name="contact-phone"
          type="tel"
        />
      </div>
      <div className="field-pair field-pair--wide staff-settings-calendar-colors">
        <h3 className="staff-settings-subheading">{t("settings.bank")}</h3>
        <p className="staff-settings-calendar-colors__hint">{t("settings.bankHint")}</p>
        <div className="staff-settings-calendar-colors__grid">
          <div className="field-pair">
            <label htmlFor="promptpay-id">{t("settings.promptpay")}</label>
            <input
              aria-describedby="promptpay-id-hint"
              defaultValue={settings.promptPayId ?? ""}
              disabled={disabled}
              id="promptpay-id"
              name="promptpay-id"
              type="text"
            />
            <span className="staff-settings-calendar-colors__hint" id="promptpay-id-hint">
              {t("settings.promptpayHint")}
            </span>
          </div>
          <div className="field-pair">
            <label htmlFor="bank-name">{t("settings.bankName")}</label>
            <input
              defaultValue={settings.bankName ?? ""}
              disabled={disabled}
              id="bank-name"
              name="bank-name"
              type="text"
            />
          </div>
          <div className="field-pair">
            <label htmlFor="account-name">{t("settings.accountName")}</label>
            <input
              defaultValue={settings.accountName ?? ""}
              disabled={disabled}
              id="account-name"
              name="account-name"
              type="text"
            />
          </div>
          <div className="field-pair">
            <label htmlFor="account-number">{t("settings.accountNumber")}</label>
            <input
              defaultValue={settings.accountNumber ?? ""}
              disabled={disabled}
              id="account-number"
              inputMode="numeric"
              name="account-number"
              type="text"
            />
          </div>
        </div>
      </div>
      <div className="field-pair">
        <label htmlFor="check-in-from">{t("settings.checkInFrom")}</label>
        <input
          defaultValue={settings.checkInFrom}
          disabled={disabled}
          id="check-in-from"
          name="check-in-from"
          type="text"
        />
      </div>
      <div className="field-pair">
        <label htmlFor="check-in-until">{t("settings.checkInUntil")}</label>
        <input
          defaultValue={settings.checkInUntil}
          disabled={disabled}
          id="check-in-until"
          name="check-in-until"
          type="text"
        />
      </div>
      <div className="field-pair">
        <label htmlFor="quiet-hours">{t("settings.quietHours")}</label>
        <input
          defaultValue={settings.quietHours}
          disabled={disabled}
          id="quiet-hours"
          name="quiet-hours"
          type="text"
        />
      </div>
      <div className="field-pair">
        <label htmlFor="currency">{t("settings.currency")}</label>
        <select defaultValue={settings.currency} disabled={disabled} id="currency" name="currency">
          <option value="thb">THB (฿)</option>
          <option value="usd">USD ($)</option>
        </select>
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="line-url">{t("settings.lineLink")}</label>
        <input
          defaultValue={settings.lineUrl ?? ""}
          disabled={disabled}
          id="line-url"
          name="line-url"
          placeholder="https://line.me/..."
          type="url"
        />
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="whatsapp-url">{t("settings.whatsappLink")}</label>
        <input
          defaultValue={settings.whatsappUrl ?? ""}
          disabled={disabled}
          id="whatsapp-url"
          name="whatsapp-url"
          placeholder="https://wa.me/..."
          type="url"
        />
      </div>
      <div className="field-pair field-pair--wide staff-settings-subsection">
        <h3 className="staff-settings-subheading">{t("settings.social")}</h3>
        <p className="staff-settings-calendar-colors__hint">{t("settings.socialHint")}</p>
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="facebook-url">{t("settings.facebook")}</label>
        <input
          defaultValue={settings.facebookUrl ?? ""}
          disabled={disabled}
          id="facebook-url"
          name="facebook-url"
          placeholder="https://facebook.com/..."
          type="url"
        />
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="tiktok-url">{t("settings.tiktok")}</label>
        <input
          defaultValue={settings.tiktokUrl ?? ""}
          disabled={disabled}
          id="tiktok-url"
          name="tiktok-url"
          placeholder="https://tiktok.com/@..."
          type="url"
        />
      </div>
      <div className="field-pair field-pair--wide staff-settings-calendar-colors">
        <h3 className="staff-settings-subheading">{t("settings.calendarColors")}</h3>
        <p className="staff-settings-calendar-colors__hint">{t("settings.calendarHint")}</p>
        <div className="staff-settings-calendar-colors__grid">
          <div className="field-pair">
            <label htmlFor="calendar-color-available">{t("settings.colorAvailable")}</label>
            <input
              defaultValue={settings.calendarColors.available}
              disabled={disabled}
              id="calendar-color-available"
              name="calendar-color-available"
              type="color"
            />
          </div>
          <div className="field-pair">
            <label htmlFor="calendar-color-closed">{t("settings.colorClosed")}</label>
            <input
              defaultValue={settings.calendarColors.closed}
              disabled={disabled}
              id="calendar-color-closed"
              name="calendar-color-closed"
              type="color"
            />
          </div>
          <div className="field-pair">
            <label htmlFor="calendar-color-sold-out">{t("settings.soldOut")}</label>
            <input
              defaultValue={settings.calendarColors.soldOut}
              disabled={disabled}
              id="calendar-color-sold-out"
              name="calendar-color-sold-out"
              type="color"
            />
          </div>
          <div className="field-pair">
            <label htmlFor="calendar-color-booking">{t("settings.reservations")}</label>
            <input
              defaultValue={settings.calendarColors.booking}
              disabled={disabled}
              id="calendar-color-booking"
              name="calendar-color-booking"
              type="color"
            />
          </div>
        </div>
        <div className="calendar-color-legend" aria-hidden="true">
          <span
            className="calendar-color-legend__swatch calendar-color-legend__swatch--available"
            style={{ background: settings.calendarColors.available }}
          />
          {t("settings.available")}
          <span
            className="calendar-color-legend__swatch calendar-color-legend__swatch--closed"
            style={{ background: settings.calendarColors.closed }}
          />
          {t("settings.closed")}
          <span
            className="calendar-color-legend__swatch"
            style={{ background: settings.calendarColors.soldOut }}
          />
          {t("settings.soldOut")}
          <span
            className="calendar-color-legend__swatch calendar-color-legend__swatch--booking"
            style={{ background: settings.calendarColors.booking }}
          />
          {t("settings.reservations")}
        </div>
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="house-rules">{t("settings.houseRules")}</label>
        <textarea
          defaultValue={settings.houseRules.join("\n")}
          disabled={disabled}
          id="house-rules"
          name="house-rules"
          rows={5}
        />
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="cancellation-policy">{t("settings.cancellation")}</label>
        <textarea
          defaultValue={settings.cancellationPolicy}
          disabled={disabled}
          id="cancellation-policy"
          name="cancellation-policy"
          rows={4}
        />
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="privacy-policy">{t("settings.privacy")}</label>
        <textarea
          defaultValue={settings.privacyPolicy}
          disabled={disabled}
          id="privacy-policy"
          name="privacy-policy"
          rows={4}
        />
      </div>
      <div className="field-pair field-pair--wide">
        <label htmlFor="terms-summary">{t("settings.terms")}</label>
        <textarea
          defaultValue={settings.termsSummary}
          disabled={disabled}
          id="terms-summary"
          name="terms-summary"
          rows={4}
        />
      </div>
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
      <button className="button button--primary" disabled={disabled || pending} type="submit">
        {pending ? t("common.saving") : t("settings.saveProperty")}
      </button>
    </form>
  );
}
