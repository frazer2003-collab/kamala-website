"use server";

import { sendGuestStayReceiptEmail } from "@/lib/staff-reservation-slip-send";
import { requireStaffSessionDetails } from "@/lib/staff-auth";
import { loadStaffReservationSlip } from "@/lib/staff-reservation-slip-load";
import { stayReceiptEmailRecipient } from "@/lib/staff-reservation-slip-email";

export type StaffReservationSlipEmailState = {
  error?: string;
  success?: string;
};

export async function emailStaffReservationSlip(
  _previous: StaffReservationSlipEmailState,
  formData: FormData,
): Promise<StaffReservationSlipEmailState> {
  await requireStaffSessionDetails();

  const kind = String(formData.get("kind") ?? "");
  const id = String(formData.get("id") ?? "");
  const slip = await loadStaffReservationSlip(kind, id);
  if (!slip) {
    return { error: "That reservation could not be found." };
  }

  const to = stayReceiptEmailRecipient(slip);
  if (!to) {
    return {
      error: "This stay has no guest email, so the receipt was not sent.",
    };
  }

  const result = await sendGuestStayReceiptEmail(slip);
  if (!result.ok) {
    if (result.reason === "missing-config") {
      return {
        error: "Email is not set up, so the receipt was not sent.",
      };
    }
    return { error: "The receipt could not be sent. Try again." };
  }

  return { success: `Stay receipt sent to ${to}.` };
}
