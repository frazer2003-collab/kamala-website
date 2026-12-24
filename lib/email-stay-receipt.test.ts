import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { StaffBooking } from "./booking-requests";
import { sendGuestStayReceiptEmail } from "./staff-reservation-slip-send";
import type { PropertySettings } from "./property-settings";
import { buildWebsiteReservationSlip } from "./staff-reservation-slip";

const settings = {
  propertyName: "Kamala's Boutique Guesthouse",
  propertyTagline: "Chiang Mai Old City",
  contactEmail: "bookings@kamalaguesthouse.com",
  contactPhone: "+66986494996",
  addressLine: "2/7 Tha Phae Rd Soi 6",
  currency: "thb",
} as PropertySettings;

function slipFor(contact: string) {
  const booking = {
    databaseId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    id: "AAAAAAAA",
    guest: "Mali Srisuk",
    room: "Superior Double or Twin Room",
    dates: "24 Dec-26 Dec",
    nights: 2,
    status: "confirmed",
    requestedAt: "Recently",
    createdAt: "2026-12-01T04:00:00.000Z",
    note: "",
    contact,
    phone: "0812345678",
    arrivalDate: "2026-12-24",
    departureDate: "2026-12-26",
    roomId: "courtyard",
    estimatedTotal: 1800,
    depositAmount: 1800,
    depositPaid: true,
    bookingSource: "website",
    stayStatus: "expected",
    stayEndReason: null,
    staffNote: "",
    roomUnitId: "unit-113",
    roomNumber: "113",
    bedSetup: "twin",
    bankTransferClaimed: false,
    stripePaymentIntentId: "pi_123",
    paymentCollectedVia: "stripe",
  } as StaffBooking;

  const slip = buildWebsiteReservationSlip({
    booking,
    settings,
    issuedOn: "2026-12-24",
  });
  assert.ok(slip);
  return slip!;
}

describe("sendGuestStayReceiptEmail", () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.RESEND_API_KEY;
  const originalFrom = process.env.BOOKING_EMAIL_FROM;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalKey;
    if (originalFrom === undefined) delete process.env.BOOKING_EMAIL_FROM;
    else process.env.BOOKING_EMAIL_FROM = originalFrom;
  });

  it("does not call Resend when the stay has no guest email", async () => {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    process.env.RESEND_API_KEY = "re_test";
    process.env.BOOKING_EMAIL_FROM = "Kamala <bookings@example.com>";

    const result = await sendGuestStayReceiptEmail(
      slipFor("walk-in@kamala.local"),
    );
    assert.equal(result.ok, false);
    assert.equal(called, false);
  });

  it("sends the receipt through Resend with the PDF attached", async () => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.BOOKING_EMAIL_FROM = "Kamala <bookings@example.com>";

    let payload: {
      to?: string;
      subject?: string;
      text?: string;
      attachments?: Array<{ filename?: string; content?: string }>;
    } = {};
    globalThis.fetch = (async (_url, init) => {
      payload = JSON.parse(String(init?.body ?? "{}"));
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const result = await sendGuestStayReceiptEmail(slipFor("mali@example.com"));
    assert.equal(result.ok, true);
    assert.equal(payload.to, "mali@example.com");
    assert.match(payload.subject ?? "", /Stay receipt AAAAAAAA/);
    assert.match(payload.text ?? "", /Mali Srisuk/);
    assert.match(payload.text ?? "", /#113/);
    assert.equal(payload.attachments?.[0]?.filename, "kamala-receipt-AAAAAAAA.pdf");
    assert.ok((payload.attachments?.[0]?.content?.length ?? 0) > 20);
  });

  it("reports a failed send instead of claiming success", async () => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.BOOKING_EMAIL_FROM = "Kamala <bookings@example.com>";
    globalThis.fetch = (async () =>
      new Response("nope", { status: 500 })) as typeof fetch;

    const result = await sendGuestStayReceiptEmail(slipFor("mali@example.com"));
    assert.deepEqual(result, { ok: false, reason: "send-failed" });
  });
});
