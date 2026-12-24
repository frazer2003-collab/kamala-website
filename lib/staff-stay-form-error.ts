import { MAX_STAY_NIGHTS, MIN_STAY_NIGHTS } from "@/lib/stay-dates";
import {
  formatOverlapErrorMessage,
  parseOverlapDays,
} from "@/lib/stay-overlap";

export function staffStayFormErrorMessage(options: {
  error?: string | null;
  detail?: string | null;
  overlap?: string | null;
}) {
  const error = options.error ?? "";
  const errorDetail = options.detail?.trim() ?? "";
  const overlapMessage =
    error === "overlap"
      ? formatOverlapErrorMessage(parseOverlapDays(options.overlap ?? undefined))
      : null;

  const base =
    error === "calendar-read-only"
      ? "Your account can view reservations but not make changes."
      : error === "invalid-custom-total"
        ? "Enter a stay total of 0 or more, or leave blank to use the usual rate for these dates."
        : error === "invalid-source"
          ? "Choose a booking source."
          : error === "invalid-bed"
            ? "Choose bed type: TWN or DBL."
            : error === "payment-method"
              ? "Choose Cash, Thai bank, or Stripe when marking Paid (not needed for Airbnb, Booking.com, or Expedia)."
              : error === "cancel-reason"
                ? "Choose whether this is a cancellation or a no-show before removing the stay."
                : error === "refund-failed"
                  ? "The card refund did not go through, so the stay is still reserved. Check the payment in Stripe, then try again."
                  : error === "invalid-name"
                    ? "Enter the guest name before saving."
                    : error === "invalid-phone"
                      ? "Enter a valid phone number with at least 7 digits, or leave phone blank."
                      : error === "invalid-email"
                        ? "Enter a valid email, or leave blank if the guest has no email."
                        : error === "conversation-token"
                          ? "Guest email was saved, but the conversation link could not be created. Try saving again."
                          : error === "invalid-dates"
                            ? `Choose a stay between ${MIN_STAY_NIGHTS} and ${MAX_STAY_NIGHTS} nights.`
                            : error === "invalid-room-type"
                              ? "Choose a valid room type."
                              : error === "invalid-room-number"
                                ? "That room number cannot be used for this room type."
                                : error === "room-number-taken"
                                  ? "That room number is already assigned for overlapping dates."
                                  : error === "invalid-stay"
                                    ? "Confirm this bank transfer in Transfers before assigning a room."
                                    : error === "room-unit-cache"
                                      ? "Room assignment isn’t available right now. Ask whoever set up the site to refresh the connection."
                                      : error === "room-unit-rpc"
                                        ? "Room assignment isn’t set up yet. Ask whoever set up the site to finish the room-number setup."
                                        : error === "room-unit-setup"
                                          ? "Room numbers aren’t ready on this site yet. Ask whoever set up the site to finish setup."
                                          : error === "save-failed"
                                            ? "Could not save this reservation."
                                            : overlapMessage;

  if (!base) {
    return null;
  }

  if (
    errorDetail &&
    error !== "room-unit-rpc" &&
    error !== "room-unit-cache" &&
    error !== "room-unit-setup"
  ) {
    return `${base} ${errorDetail}`;
  }

  return base;
}
