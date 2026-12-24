import {
  EMAIL,
  EMAIL_FONT_BODY,
  EMAIL_FONT_DISPLAY,
  escapeHtml,
} from "@/lib/email-theme";
import type { StaffReservationSlip } from "@/lib/staff-reservation-slip";

export type StayReceiptEmailCopy = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export function stayReceiptEmailRecipient(slip: StaffReservationSlip) {
  return slip.guestEmail;
}

export function buildStayReceiptEmailCopy(
  slip: StaffReservationSlip,
): StayReceiptEmailCopy | null {
  const to = stayReceiptEmailRecipient(slip);
  if (!to) {
    return null;
  }

  const subject = `Stay receipt ${slip.confirmationCode} · ${slip.propertyName}`;
  const intro = `Here is your stay receipt from ${slip.propertyName}.`;
  const paymentLines = [
    slip.paymentLabel,
    slip.stayTotalLabel ? `Stay total ${slip.stayTotalLabel}` : null,
    slip.amountPaidLabel ? `Amount collected ${slip.amountPaidLabel}` : null,
  ].filter((line): line is string => Boolean(line));
  const contact = [slip.addressLine, slip.contactPhone, slip.contactEmail]
    .filter(Boolean)
    .join(" · ");

  const text = [
    slip.propertyName,
    slip.propertyTagline,
    "",
    "Stay receipt",
    `Issued ${slip.issuedLabel}`,
    "",
    intro,
    "",
    ...slip.lines.map((line) => `${line.label}: ${line.value}`),
    "",
    "Payment",
    ...paymentLines,
    "",
    slip.footnote,
    contact || null,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const lineRows = slip.lines
    .map(
      (line) => `
        <tr>
          <td style="padding: 8px 12px 8px 0; color: ${EMAIL.muted}; vertical-align: top; width: 38%;">${escapeHtml(line.label)}</td>
          <td style="padding: 8px 0; color: ${EMAIL.ink};">${escapeHtml(line.value)}</td>
        </tr>`,
    )
    .join("");

  const html = `
    <div style="font-family: ${EMAIL_FONT_BODY}; color: ${EMAIL.ink}; line-height: 1.5; max-width: 620px;">
      <p style="margin: 0 0 16px;">${escapeHtml(intro)}</p>
      <div style="border: 1px solid ${EMAIL.border}; border-radius: 12px; padding: 20px 18px; background: ${EMAIL.surface};">
        <h1 style="margin: 0; font-family: ${EMAIL_FONT_DISPLAY}; font-size: 1.35rem; line-height: 1.25;">${escapeHtml(slip.propertyName)}</h1>
        ${
          slip.propertyTagline
            ? `<p style="margin: 6px 0 0; color: ${EMAIL.muted};">${escapeHtml(slip.propertyTagline)}</p>`
            : ""
        }
        <p style="margin: 16px 0 0; font-weight: 700;">Stay receipt</p>
        <p style="margin: 4px 0 0; color: ${EMAIL.muted};">Issued ${escapeHtml(slip.issuedLabel)}</p>
        <table style="border-collapse: collapse; width: 100%; margin-top: 16px;">
          ${lineRows}
        </table>
        <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid ${EMAIL.border};">
          <p style="margin: 0; color: ${EMAIL.muted};">Payment</p>
          <p style="margin: 4px 0 0;"><strong>${escapeHtml(slip.paymentLabel)}</strong></p>
          ${
            slip.stayTotalLabel
              ? `<p style="margin: 4px 0 0;">Stay total ${escapeHtml(slip.stayTotalLabel)}</p>`
              : ""
          }
          ${
            slip.amountPaidLabel
              ? `<p style="margin: 4px 0 0;">Amount collected ${escapeHtml(slip.amountPaidLabel)}</p>`
              : ""
          }
        </div>
        <p style="margin: 16px 0 0; color: ${EMAIL.muted}; font-size: 0.92rem;">${escapeHtml(slip.footnote)}</p>
        ${
          contact
            ? `<p style="margin: 8px 0 0; color: ${EMAIL.muted}; font-size: 0.92rem;">${escapeHtml(contact)}</p>`
            : ""
        }
      </div>
    </div>
  `;

  return { to, subject, text, html };
}
