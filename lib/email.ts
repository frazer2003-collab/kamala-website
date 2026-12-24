import { formatBedSetup, parseBedSetup } from "@/lib/bed-setup";
import {
  buildGuestChatNotificationCopy,
  buildGuestChatNotificationHtml,
  guestChangeStayText,
} from "@/lib/guest-chat-email";
import {
  guestConversationBlockHtml,
  guestConversationBlockText,
} from "@/lib/guest-email-conversation";
import { EMAIL_FONT_BODY, escapeHtml } from "@/lib/email-theme";
import {
  reservationSlipPdfFilename,
  type StaffReservationSlip,
} from "@/lib/staff-reservation-slip";
import { buildStayReceiptEmailCopy } from "@/lib/staff-reservation-slip-email";
import { buildReservationSlipPdf } from "@/lib/staff-reservation-slip-pdf";
import {
  staffBankRefundCopy,
  staffBankRefundWaitingCopy,
  staffCardRefundCopy,
} from "@/lib/refund-notice";
import { getStaffNotificationRecipients } from "@/lib/staff-notification-emails";

type StaffBookingEmail = {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomName: string;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  estimatedTotal: number;
  note: string;
  depositPaid?: number;
  bedSetup?: string | null;
};

type EmailResult =
  | { ok: true }
  | { ok: false; reason: "missing-config" | "send-failed" };

const EMAIL_FONT = EMAIL_FONT_BODY;

export async function sendStaffBookingEmail(
  booking: StaffBookingEmail,
): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;
  const staffRecipients = await getStaffNotificationRecipients();

  if (!apiKey || !from || staffRecipients.length === 0) {
    return { ok: false, reason: "missing-config" };
  }

  const subject = booking.depositPaid
    ? `Paid in full: ${booking.roomName}`
    : `New booking request: ${booking.roomName}`;
  const note = booking.note || "No note added.";
  const headline = booking.depositPaid
    ? "Paid in full — room reserved"
    : "New booking request";
  const intro = booking.depositPaid
    ? "A guest paid the full stay and the room is reserved pending your review."
    : "A guest has requested a room through the Kamala website.";
  const bedSetupLabel = parseBedSetup(booking.bedSetup ?? undefined);
  const text = [
    headline,
    "",
    intro,
    "",
    `Guest: ${booking.guestName}`,
    `Email: ${booking.guestEmail}`,
    `Phone: ${booking.guestPhone}`,
    `Room: ${booking.roomName}`,
    `Dates: ${booking.arrivalDate} to ${booking.departureDate}`,
    `Nights: ${booking.nights}`,
    bedSetupLabel ? `Bed setup: ${formatBedSetup(bedSetupLabel)}` : "",
    `Stay total: $${booking.estimatedTotal}`,
    booking.depositPaid ? `Amount paid: $${booking.depositPaid}` : "",
    "",
    "Guest note:",
    note,
    "",
    "Open Transfers → Bank payment to review and reply.",
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family: ${EMAIL_FONT}; color: oklch(22% 0.025 12); line-height: 1.5;">
      <h1 style="font-size: 1.25rem;">${escapeHtml(headline)}</h1>
      <p>${escapeHtml(intro)}</p>
      <table style="border-collapse: collapse; width: 100%; max-width: 560px;">
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Guest</td><td>${escapeHtml(booking.guestName)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Email</td><td>${escapeHtml(booking.guestEmail)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Phone</td><td>${escapeHtml(booking.guestPhone)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Room</td><td>${escapeHtml(booking.roomName)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Dates</td><td>${escapeHtml(booking.arrivalDate)} to ${escapeHtml(booking.departureDate)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Nights</td><td>${booking.nights}</td></tr>
        ${
          bedSetupLabel
            ? `<tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Bed setup</td><td>${escapeHtml(
                formatBedSetup(bedSetupLabel),
              )}</td></tr>`
            : ""
        }
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Stay total</td><td>$${booking.estimatedTotal}</td></tr>
        ${booking.depositPaid ? `<tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Amount paid</td><td>$${booking.depositPaid}</td></tr>` : ""}
      </table>
      <h2 style="font-size: 1rem; margin-top: 24px;">Guest note</h2>
      <p>${escapeHtml(note)}</p>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: staffRecipients,
      reply_to: booking.guestEmail,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

/**
 * Guest reached Thai bank / QR checkout (before I've paid).
 * Some guests transfer and never tap I've paid — staff still need the heads-up.
 */
export function staffBankPaymentToConfirmCopy({
  guestName,
  guestEmail,
  guestPhone,
  roomName,
  arrivalDate,
  departureDate,
  nights,
  amountLabel,
  staffUrl,
}: {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomName: string;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  amountLabel: string;
  staffUrl: string;
}) {
  const subject = `Thai bank / QR booking: ${roomName}`;
  const headline = "Thai bank / QR payment started";
  const intro =
    "A guest is paying by Thai bank or QR. Watch your bank app for the transfer — they may forget to tap I've paid. If the money arrives, confirm the stay in Transfers; otherwise clear the unfinished checkout.";
  const text = [
    headline,
    "",
    intro,
    "",
    `Guest: ${guestName}`,
    `Email: ${guestEmail}`,
    `Phone: ${guestPhone}`,
    `Room: ${roomName}`,
    `Dates: ${arrivalDate} to ${departureDate}`,
    `Nights: ${nights}`,
    `Amount to look for: ${amountLabel}`,
    "",
    `Open Transfers: ${staffUrl}`,
  ].join("\n");
  const html = `
    <div style="font-family: ${EMAIL_FONT}; color: oklch(22% 0.025 12); line-height: 1.5; max-width: 620px;">
      <h1 style="font-size: 1.25rem;">${escapeHtml(headline)}</h1>
      <p>${escapeHtml(intro)}</p>
      <table style="border-collapse: collapse; width: 100%; max-width: 560px;">
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Guest</td><td>${escapeHtml(guestName)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Email</td><td>${escapeHtml(guestEmail)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Phone</td><td>${escapeHtml(guestPhone)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Room</td><td>${escapeHtml(roomName)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Dates</td><td>${escapeHtml(arrivalDate)} to ${escapeHtml(departureDate)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Nights</td><td>${nights}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Amount to look for</td><td>${escapeHtml(amountLabel)}</td></tr>
      </table>
      <p style="margin-top: 24px;"><a href="${escapeHtml(staffUrl)}">Open in Transfers</a></p>
    </div>
  `;
  return { subject, text, html };
}

export async function sendStaffBankPaymentToConfirmEmail(booking: {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomName: string;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  amountLabel: string;
  staffUrl: string;
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;
  const staffRecipients = await getStaffNotificationRecipients();

  if (!apiKey || !from || staffRecipients.length === 0) {
    return { ok: false, reason: "missing-config" };
  }

  const { subject, text, html } = staffBankPaymentToConfirmCopy(booking);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: staffRecipients,
      reply_to: booking.guestEmail,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

export async function sendStaffContactMessageEmail({
  propertyName,
  to,
  guestName,
  guestEmail,
  guestPhone,
  message,
}: {
  propertyName: string;
  to: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  message: string;
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;

  if (!apiKey || !from || !to.trim()) {
    return { ok: false, reason: "missing-config" };
  }

  const subject = `Website message: ${guestName}`;
  const phoneLine = guestPhone.trim() || "Not provided";
  const text = [
    `New message from the ${propertyName} contact page.`,
    "",
    `Guest: ${guestName}`,
    `Email: ${guestEmail}`,
    `Phone: ${phoneLine}`,
    "",
    "Message:",
    message,
  ].join("\n");

  const html = `
    <div style="font-family: ${EMAIL_FONT}; color: oklch(22% 0.025 12); line-height: 1.5; max-width: 620px;">
      <h1 style="font-size: 1.25rem;">Website message</h1>
      <p>A guest wrote through the ${escapeHtml(propertyName)} contact page.</p>
      <table style="border-collapse: collapse; width: 100%; max-width: 560px;">
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Guest</td><td>${escapeHtml(guestName)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Email</td><td>${escapeHtml(guestEmail)}</td></tr>
        <tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">Phone</td><td>${escapeHtml(phoneLine)}</td></tr>
      </table>
      <h2 style="font-size: 1rem; margin-top: 24px;">Message</h2>
      <p style="white-space: pre-wrap;">${escapeHtml(message).replaceAll("\n", "<br />")}</p>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to.trim()],
      reply_to: guestEmail,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

export async function sendGuestBookingEmail({
  to,
  subject,
  body,
  chatUrl,
}: {
  to: string;
  subject: string;
  body: string;
  chatUrl?: string | null;
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;

  if (!apiKey || !from) {
    return { ok: false, reason: "missing-config" };
  }

  const text = chatUrl
    ? [body, "", guestConversationBlockText(chatUrl)].join("\n")
    : body;

  const chatHtml = chatUrl ? guestConversationBlockHtml(chatUrl) : "";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject,
      text,
      html: `
        <div style="font-family: ${EMAIL_FONT}; color: #251617; line-height: 1.5; max-width: 620px;">
          <p>${escapeHtml(body).replaceAll("\n", "<br />")}</p>
          ${chatHtml}
        </div>
      `,
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

export async function sendStaffChatNotificationEmail({
  bookingRef,
  guestName,
  roomName,
  arrivalDate,
  departureDate,
  message,
  staffUrl,
}: {
  bookingRef: string;
  guestName: string;
  roomName: string;
  arrivalDate: string;
  departureDate: string;
  message: string;
  staffUrl: string;
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;
  const staffRecipients = await getStaffNotificationRecipients();

  if (!apiKey || !from || staffRecipients.length === 0) {
    return { ok: false, reason: "missing-config" };
  }

  const subject = `[Kamala #${bookingRef}] Guest reply · ${roomName}`;
  const text = [
    "New guest message",
    "",
    `Guest: ${guestName}`,
    `Room: ${roomName}`,
    `Dates: ${arrivalDate} to ${departureDate}`,
    "",
    message,
    "",
    `Reply on staff site: ${staffUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family: ${EMAIL_FONT}; color: oklch(22% 0.025 12); line-height: 1.5; max-width: 620px;">
      <h1 style="font-size: 1.25rem;">New guest message</h1>
      <p><strong>${escapeHtml(guestName)}</strong> · ${escapeHtml(roomName)}<br />
      ${escapeHtml(arrivalDate)} to ${escapeHtml(departureDate)}</p>
      <p style="white-space: pre-wrap;">${escapeHtml(message).replaceAll("\n", "<br />")}</p>
      <p><a href="${escapeHtml(staffUrl)}">Reply on staff site</a></p>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: staffRecipients,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

export async function sendStaffStayChangeEmail({
  kind,
  guestName,
  guestEmail,
  roomName,
  arrivalDate,
  departureDate,
  pendingRoomName,
  pendingArrivalDate,
  pendingDepartureDate,
  amountLabel,
  chatUrl,
  staffUrl = null,
  refundReason = "cheaper-stay",
  cardRefundFailed = false,
  keptChargeLabel = null,
  preface = null,
}: {
  kind:
    | "changed"
    | "transfer-to-confirm"
    | "refund-to-send"
    | "refund-waiting"
    | "refund-card";
  refundReason?: "cheaper-stay" | "declined" | "cancelled" | "top-up-voided";
  cardRefundFailed?: boolean;
  /** Bank charge left on the card so the guest pays it. */
  keptChargeLabel?: string | null;
  guestName: string;
  guestEmail: string;
  roomName: string;
  arrivalDate: string;
  departureDate: string;
  pendingRoomName: string | null;
  pendingArrivalDate: string | null;
  pendingDepartureDate: string | null;
  amountLabel: string | null;
  chatUrl: string | null;
  /** Deep link into Transfers for owner-started Thai bank refunds. */
  staffUrl?: string | null;
  /** Extra first paragraph, used when a notice is sent after the fact. */
  preface?: string | null;
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;
  const staffRecipients = await getStaffNotificationRecipients();

  if (!apiKey || !from || staffRecipients.length === 0) {
    return { ok: false, reason: "missing-config" };
  }

  const bankReason =
    refundReason === "declined" || refundReason === "cancelled"
      ? refundReason
      : "cheaper-stay";

  const copy = {
    changed: {
      subject: `Stay changed: ${guestName}`,
      intro: `${guestName} changed their stay. It is already updated on the calendar.`,
      next: null as string | null,
    },
    "transfer-to-confirm": {
      subject: `Transfer to confirm: ${guestName}`,
      intro: `${guestName} wants to change their stay and says they sent ${amountLabel ?? "the difference"} by bank transfer.`,
      next: "Check the transfer, then open Transfers and tap Confirm transfer. The stay moves only after you confirm.",
    },
    "refund-to-send": staffBankRefundCopy(
      guestName,
      amountLabel ?? "the difference",
      bankReason,
    ),
    "refund-waiting": staffBankRefundWaitingCopy(
      guestName,
      amountLabel ?? "the payment",
      bankReason,
    ),
    "refund-card": staffCardRefundCopy(
      guestName,
      amountLabel ?? "the payment",
      refundReason,
      cardRefundFailed,
      keptChargeLabel,
    ),
  }[kind];

  const lines: [string, string][] = [
    ["Guest", `${guestName} (${guestEmail})`],
    ["Stay", `${roomName}, ${arrivalDate} to ${departureDate}`],
  ];
  if (kind === "transfer-to-confirm" && pendingArrivalDate && pendingDepartureDate) {
    lines.push([
      "Wants",
      `${pendingRoomName ?? roomName}, ${pendingArrivalDate} to ${pendingDepartureDate}`,
    ]);
  }
  if (amountLabel) {
    lines.push([
      kind === "refund-to-send" ||
      kind === "refund-waiting" ||
      kind === "refund-card"
        ? "Refund"
        : "Amount",
      amountLabel,
    ]);
  }

  const text = [
    preface,
    preface ? "" : null,
    copy.intro,
    "",
    ...lines.map(([label, value]) => `${label}: ${value}`),
    copy.next ? "" : null,
    copy.next,
    staffUrl ? "" : null,
    staffUrl ? `Open Transfers: ${staffUrl}` : null,
    chatUrl ? "" : null,
    chatUrl ? `Guest conversation: ${chatUrl}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const html = `
    <div style="font-family: ${EMAIL_FONT}; color: oklch(22% 0.025 12); line-height: 1.5;">
      ${preface ? `<p>${escapeHtml(preface)}</p>` : ""}
      <p>${escapeHtml(copy.intro)}</p>
      <table style="border-collapse: collapse; width: 100%; max-width: 560px;">
        ${lines
          .map(
            ([label, value]) =>
              `<tr><td style="padding: 8px 0; color: oklch(46% 0.022 12);">${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
          )
          .join("")}
      </table>
      ${copy.next ? `<p>${escapeHtml(copy.next)}</p>` : ""}
      ${
        staffUrl
          ? `<p style="margin-top: 24px;"><a href="${escapeHtml(staffUrl)}">Open in Transfers</a></p>`
          : ""
      }
      ${
        chatUrl
          ? `<p><a href="${escapeHtml(chatUrl)}">Guest conversation</a></p>`
          : ""
      }
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: staffRecipients,
      reply_to: guestEmail,
      subject: copy.subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

export async function sendGuestChatNotificationEmail({
  to,
  guestName,
  roomName,
  message,
  chatUrl,
  changeUrl = null,
  kind = "new-message",
}: {
  to: string;
  guestName: string;
  roomName: string;
  message: string;
  chatUrl: string;
  /** Used only for confirmation emails. */
  changeUrl?: string | null;
  kind?: "welcome" | "new-message" | "confirmation";
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;

  if (!apiKey || !from) {
    return { ok: false, reason: "missing-config" };
  }

  const copy = buildGuestChatNotificationCopy({
    kind,
    guestName,
    roomName,
    message,
  });

  const showChangeLink = kind === "confirmation" && Boolean(changeUrl);
  const text = [
    copy.introText,
    message.trim() ? "" : null,
    message.trim() || null,
    showChangeLink ? "" : null,
    showChangeLink && changeUrl ? guestChangeStayText(changeUrl) : null,
    "",
    guestConversationBlockText(chatUrl),
  ]
    .filter((line) => line !== null)
    .join("\n");

  const html = buildGuestChatNotificationHtml({
    kind,
    guestName,
    roomName,
    message,
    chatUrl,
    changeUrl,
  });

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: copy.subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

/** Guest stay receipt from the same stored fields as the staff e-slip preview. */
export async function sendGuestStayReceiptEmail(
  slip: StaffReservationSlip,
): Promise<EmailResult> {
  const copy = buildStayReceiptEmailCopy(slip);
  if (!copy) {
    return { ok: false, reason: "send-failed" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;

  if (!apiKey || !from) {
    return { ok: false, reason: "missing-config" };
  }

  const pdf = await buildReservationSlipPdf(slip);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: copy.to,
      subject: copy.subject,
      text: copy.text,
      html: copy.html,
      attachments: [
        {
          filename: reservationSlipPdfFilename(slip.confirmationCode),
          content: Buffer.from(pdf).toString("base64"),
        },
      ],
    }),
  });

  if (!response.ok) {
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}
