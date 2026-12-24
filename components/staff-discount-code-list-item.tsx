"use client";

import { useState } from "react";
import {
  deactivateDiscountCode,
  removeDiscountCode,
} from "@/app/staff/auth-actions";
import type { DiscountCode, DiscountCodeTiming } from "@/lib/discount-codes";

type StaffDiscountCodeListItemProps = {
  code: DiscountCode;
  roomName: string;
  timing: DiscountCodeTiming;
  usesLabel: string;
  validUntilLabel: string;
};

const timingLabels = {
  live: "Live",
  expired: "Expired",
  exhausted: "Used up",
  disabled: "Disabled",
} as const;

export function StaffDiscountCodeListItem({
  code,
  roomName,
  timing,
  usesLabel,
  validUntilLabel,
}: StaffDiscountCodeListItemProps) {
  const [confirming, setConfirming] = useState<"disable" | "remove" | null>(null);
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <li className="staff-promotions-list__item">
      <div className="staff-promotions-list__main">
        <div className="staff-promotions-list__title-row">
          <strong>{code.code}</strong>
          <span
            className={`staff-promotions-list__timing staff-promotions-list__timing--${timing === "live" ? "live" : "ended"}`}
          >
            {timingLabels[timing]}
          </span>
        </div>
        <span className="staff-promotions-list__meta">
          <span className="staff-promotions-list__rate">{code.percentOff}% off</span>
          <span className="staff-promotions-list__dates">{roomName}</span>
        </span>
        <span className="staff-promotions-list__facts">
          <span>{usesLabel}</span>
          <span>{validUntilLabel}</span>
        </span>
        {code.label ? (
          <span className="staff-promotions-list__label">Receipt: {code.label}</span>
        ) : null}
      </div>

      <div className="staff-promotions-list__actions">
        {confirming === "disable" ? (
          <form action={deactivateDiscountCode} className="staff-promotions-list__confirm">
            <input name="code-id" type="hidden" value={code.id} />
            <p className="staff-promotions-list__confirm-copy">
              Disable <strong>{code.code}</strong>? Guests cannot use it after this.
            </p>
            <div className="staff-promotions-list__confirm-actions">
              <button className="button button--danger" type="submit">
                Disable code
              </button>
              <button
                className="button button--quiet"
                onClick={() => setConfirming(null)}
                type="button"
              >
                Keep live
              </button>
            </div>
          </form>
        ) : confirming === "remove" ? (
          <form action={removeDiscountCode} className="staff-promotions-list__confirm">
            <input name="code-id" type="hidden" value={code.id} />
            <p className="staff-promotions-list__confirm-copy">
              Remove <strong>{code.code}</strong> from this list? This cannot be undone.
            </p>
            <div className="staff-promotions-list__confirm-actions">
              <button className="button button--danger" type="submit">
                Remove code
              </button>
              <button
                className="button button--quiet"
                onClick={() => setConfirming(null)}
                type="button"
              >
                Keep it
              </button>
            </div>
          </form>
        ) : (
          <>
            <button className="button button--quiet" onClick={copyCode} type="button">
              {copied ? "Copied" : "Copy"}
            </button>
            {timing === "live" ? (
              <button
                className="button button--quiet"
                onClick={() => setConfirming("disable")}
                type="button"
              >
                Disable
              </button>
            ) : (
              <button
                className="button button--quiet"
                onClick={() => setConfirming("remove")}
                type="button"
              >
                Remove
              </button>
            )}
          </>
        )}
      </div>
    </li>
  );
}
