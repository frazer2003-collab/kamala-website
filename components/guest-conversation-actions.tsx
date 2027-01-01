"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelGuestBooking } from "@/app/booking/change/actions";
import { guestCopy, localizeGuestVisibleMessage } from "@/lib/guest-site-copy";
import type { Locale } from "@/lib/i18n";

export function GuestConversationActions({
  changeHref,
  canModify,
  canCancel,
  locale,
  token,
}: {
  changeHref: string;
  canModify: boolean;
  canCancel: boolean;
  locale: Locale;
  token: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);

  if (cancelled) {
    return (
      <p className="booking-chat-page__actions-note" role="status">
        {guestCopy(locale, "messagesCancelled")}
      </p>
    );
  }

  if (!canModify && !canCancel) {
    return null;
  }

  function onCancel() {
    const ok = window.confirm(guestCopy(locale, "messagesCancelConfirm"));
    if (!ok) return;
    setError(null);
    startTransition(async () => {
      const result = await cancelGuestBooking(token);
      if (!result.ok) {
        setError(localizeGuestVisibleMessage(result.message, locale));
        return;
      }
      setCancelled(true);
      router.refresh();
    });
  }

  return (
    <div className="booking-chat-page__actions">
      {canModify ? (
        <Link className="button button--primary" href={changeHref} prefetch={false}>
          {guestCopy(locale, "messagesModify")}
        </Link>
      ) : null}
      {canCancel ? (
        <button
          className="button button--secondary"
          disabled={pending}
          onClick={onCancel}
          type="button"
        >
          {pending ? guestCopy(locale, "messagesCancelling") : guestCopy(locale, "messagesCancel")}
        </button>
      ) : null}
      {error ? (
        <p className="booking-chat-page__actions-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
