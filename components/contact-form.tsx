"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { sendContactMessage } from "@/app/contact-actions";
import { useGuestLocale } from "@/components/guest-locale-provider";
import { guestCopy, guestCopyReplace, localizeGuestVisibleMessage } from "@/lib/guest-site-copy";
import { ContactTurnstile } from "@/components/contact-turnstile";
import {
  CONTACT_MESSAGE_MAX_LENGTH,
  initialContactFormState,
} from "@/lib/contact-message";
import {
  CONTACT_HONEYPOT_FIELD,
  CONTACT_STARTED_AT_FIELD,
} from "@/lib/contact-spam";

type ContactFormProps = {
  canEmail: boolean;
  propertyName: string;
  turnstileSiteKey?: string | null;
};

export function ContactForm({
  canEmail,
  propertyName,
  turnstileSiteKey = null,
}: ContactFormProps) {
  const locale = useGuestLocale();
  const [state, formAction, pending] = useActionState(
    sendContactMessage,
    initialContactFormState(),
  );
  const [startedAt, setStartedAt] = useState("");
  const formErrorId = useId();
  const nameErrorId = useId();
  const emailErrorId = useId();
  const phoneErrorId = useId();
  const messageErrorId = useId();

  useEffect(() => {
    setStartedAt(String(Date.now()));
  }, []);

  if (!canEmail) {
    return (
      <div className="contact-form contact-form--unavailable">
        <p className="form-message form-message--setup" role="status">
          {guestCopyReplace(locale, "contactUnavailable", { property: propertyName })}
        </p>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="contact-form contact-form--success" aria-live="polite">
        <p className="form-message form-message--success" role="status">
          {state.message ? localizeGuestVisibleMessage(state.message, locale) : state.message}
        </p>
        <p className="contact-form__success-note">
          {guestCopy(locale, "contactSuccessNote")}
        </p>
        <a className="button button--secondary" href="/contact">
          {guestCopy(locale, "sendAnother")}
        </a>
      </div>
    );
  }

  return (
    <form action={formAction} className="contact-form booking-form" noValidate>
      {state.status === "error" && state.message ? (
        <p className="form-message form-message--error" id={formErrorId} role="alert">
          {localizeGuestVisibleMessage(state.message, locale)}
        </p>
      ) : null}

      <div className="contact-form__honeypot" aria-hidden="true">
        <label htmlFor="contact-company-website">Company website</label>
        <input
          autoComplete="off"
          id="contact-company-website"
          name={CONTACT_HONEYPOT_FIELD}
          tabIndex={-1}
          type="text"
        />
      </div>
      <input
        name={CONTACT_STARTED_AT_FIELD}
        type="hidden"
        value={startedAt}
        readOnly
      />

      <div className="field-pair">
        <label htmlFor="contact-guest-name">
          {guestCopy(locale, "contactName")}{" "}
          <span className="field-required">{guestCopy(locale, "required")}</span>
        </label>
        <input
          aria-describedby={state.fieldErrors?.guestName ? nameErrorId : undefined}
          aria-invalid={state.fieldErrors?.guestName ? true : undefined}
          autoComplete="name"
          defaultValue={state.values.guestName}
          id="contact-guest-name"
          name="guest-name"
          required
          type="text"
        />
        {state.fieldErrors?.guestName ? (
          <p className="field-error" id={nameErrorId}>
            {localizeGuestVisibleMessage(state.fieldErrors.guestName, locale)}
          </p>
        ) : null}
      </div>

      <div className="field-pair">
        <label htmlFor="contact-guest-email">
          {guestCopy(locale, "contactEmail")}{" "}
          <span className="field-required">{guestCopy(locale, "required")}</span>
        </label>
        <input
          aria-describedby={state.fieldErrors?.guestEmail ? emailErrorId : undefined}
          aria-invalid={state.fieldErrors?.guestEmail ? true : undefined}
          autoComplete="email"
          defaultValue={state.values.guestEmail}
          id="contact-guest-email"
          inputMode="email"
          name="guest-email"
          required
          type="email"
        />
        {state.fieldErrors?.guestEmail ? (
          <p className="field-error" id={emailErrorId}>
            {localizeGuestVisibleMessage(state.fieldErrors.guestEmail, locale)}
          </p>
        ) : null}
      </div>

      <div className="field-pair field-pair--wide">
        <label htmlFor="contact-guest-phone">{guestCopy(locale, "contactPhone")}</label>
        <input
          aria-describedby={state.fieldErrors?.guestPhone ? phoneErrorId : undefined}
          aria-invalid={state.fieldErrors?.guestPhone ? true : undefined}
          autoComplete="tel"
          defaultValue={state.values.guestPhone}
          id="contact-guest-phone"
          inputMode="tel"
          name="guest-phone"
          type="tel"
        />
        {state.fieldErrors?.guestPhone ? (
          <p className="field-error" id={phoneErrorId}>
            {localizeGuestVisibleMessage(state.fieldErrors.guestPhone, locale)}
          </p>
        ) : null}
      </div>

      <div className="field-pair field-pair--wide">
        <label htmlFor="contact-message">
          {guestCopy(locale, "contactMessage")}{" "}
          <span className="field-required">{guestCopy(locale, "required")}</span>
        </label>
        <textarea
          aria-describedby={state.fieldErrors?.message ? messageErrorId : undefined}
          aria-invalid={state.fieldErrors?.message ? true : undefined}
          defaultValue={state.values.message}
          id="contact-message"
          maxLength={CONTACT_MESSAGE_MAX_LENGTH}
          name="message"
          required
          rows={6}
        />
        {state.fieldErrors?.message ? (
          <p className="field-error" id={messageErrorId}>
            {localizeGuestVisibleMessage(state.fieldErrors.message, locale)}
          </p>
        ) : null}
      </div>

      {turnstileSiteKey ? <ContactTurnstile siteKey={turnstileSiteKey} /> : null}

      <button
        aria-describedby={state.status === "error" ? formErrorId : undefined}
        className="button button--primary"
        disabled={pending || !startedAt}
        type="submit"
      >
        {pending ? guestCopy(locale, "sending") : guestCopy(locale, "sendMessage")}
      </button>
    </form>
  );
}
