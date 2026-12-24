import {
  reservationSlipPdfFilename,
  type StaffReservationSlip,
} from "@/lib/staff-reservation-slip";
import { buildStayReceiptEmailCopy } from "@/lib/staff-reservation-slip-email";
import { buildReservationSlipPdf } from "@/lib/staff-reservation-slip-pdf";

type StayReceiptEmailResult =
  | { ok: true }
  | { ok: false; reason: "missing-config" | "send-failed" };

/** Guest stay receipt from the same stored fields as the staff e-slip preview. */
export async function sendGuestStayReceiptEmail(
  slip: StaffReservationSlip,
): Promise<StayReceiptEmailResult> {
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
