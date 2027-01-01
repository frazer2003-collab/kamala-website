"use server";

import {
  closeBookingConversation,
  getBookingByConversationToken,
  isChatReadOnly,
  listBookingMessages,
  recordGuestChatMessage,
  recordStaffChatMessage,
  toGuestChatContext,
  type ChatMessage,
} from "@/lib/booking-chat";
import {
  requireStaffCalendarWrite,
  requireStaffSession,
} from "@/lib/staff-auth";
import { createStaffSupabaseClient } from "@/lib/supabase";
import { guestRateLimitOrNull } from "@/lib/enforce-request-rate-limit";
import { revalidatePath } from "next/cache";

export type ChatActionState = {
  error?: string;
  message?: ChatMessage;
  /** true = notified, false = notify failed, null/undefined = no email attempt */
  emailSent?: boolean | null;
  /** Increments on each successful send so the client can reset the form once. */
  sentAt?: number;
};

async function getStaffBooking(bookingId: string) {
  const supabase = createStaffSupabaseClient();
  const { data, error } = await supabase
    .from("booking_requests")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data;
}

export async function loadStaffBookingMessages(
  bookingId: string,
  after?: string,
): Promise<{ messages: ChatMessage[]; error?: string }> {
  await requireStaffSession();

  if (!bookingId) {
    return { messages: [], error: "Missing booking." };
  }

  const result = await listBookingMessages(bookingId, after);
  return { messages: result.messages, error: result.error ?? undefined };
}

export async function loadGuestBookingMessages(
  token: string,
  after?: string,
): Promise<{
  messages: ChatMessage[];
  context?: ReturnType<typeof toGuestChatContext>;
  readOnly?: boolean;
  error?: string;
}> {
  const limited = await guestRateLimitOrNull("chatPoll");
  if (limited) {
    return { messages: [], error: limited };
  }

  const booking = await getBookingByConversationToken(token);

  if (!booking) {
    return { messages: [], error: "This conversation link is not valid." };
  }

  const result = await listBookingMessages(booking.id, after);
  return {
    messages: result.messages,
    context: toGuestChatContext(booking),
    readOnly: isChatReadOnly(booking.status),
    error: result.error ?? undefined,
  };
}

export async function closeStaffConversation(bookingId: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  await requireStaffCalendarWrite();

  const id = bookingId.trim();
  if (!id) {
    return { ok: false, error: "Missing booking." };
  }

  const booking = await getStaffBooking(id);
  if (!booking) {
    return { ok: false, error: "Could not find this booking." };
  }

  const result = await closeBookingConversation(booking);
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.reason === "closed"
          ? "This conversation is already closed."
          : "Could not close the conversation. Try again.",
    };
  }

  revalidatePath("/staff");
  revalidatePath("/staff/calendar");
  revalidatePath("/booking/messages");

  return { ok: true };
}

export async function sendStaffChatMessage(
  _prevState: ChatActionState,
  formData: FormData,
): Promise<ChatActionState> {
  await requireStaffSession();

  const bookingId = String(formData.get("booking-id") ?? "").trim();
  const body = String(formData.get("message") ?? "").trim();

  if (!bookingId || !body) {
    return { error: "Enter a message before sending." };
  }

  const booking = await getStaffBooking(bookingId);
  if (!booking) {
    return { error: "Could not find this booking." };
  }

  if (booking.status === "declined") {
    return { error: "This conversation is closed." };
  }

  const result = await recordStaffChatMessage({ booking, body });
  if (!result.ok || !("message" in result) || !result.message) {
    return { error: "Could not send your message. Try again." };
  }

  // Do not revalidate the host page — remounting the chat island fights local state.
  return {
    message: result.message,
    emailSent: result.emailSent ?? null,
    sentAt: Date.now(),
  };
}

export async function sendGuestChatMessage(
  _prevState: ChatActionState,
  formData: FormData,
): Promise<ChatActionState> {
  const limited = await guestRateLimitOrNull("chatSend");
  if (limited) {
    return { error: limited };
  }

  const token = String(formData.get("token") ?? "").trim();
  const body = String(formData.get("message") ?? "").trim();

  if (!token || !body) {
    return { error: "Enter a message before sending." };
  }

  const booking = await getBookingByConversationToken(token);
  if (!booking) {
    return { error: "This conversation link is not valid." };
  }

  if (isChatReadOnly(booking.status)) {
    return { error: "This conversation is closed." };
  }

  const result = await recordGuestChatMessage({
    booking,
    body,
    senderEmail: booking.guest_email,
  });

  if (!result.ok || !("message" in result) || !result.message) {
    return { error: "Could not send your message. Try again." };
  }

  // Do not revalidate the host page — remounting the chat island fights local state.
  return {
    message: result.message,
    emailSent: result.emailSent ?? null,
    sentAt: Date.now(),
  };
}
