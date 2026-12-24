import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { StaffBooking } from "./booking-requests";
import type { PropertySettings } from "./property-settings";
import type { StaffRoomBlock } from "./room-blocks";
import {
  buildChannelReservationSlip,
  buildWebsiteReservationSlip,
  parseReservationSlipKind,
  reservationSlipHref,
  reservationSlipPdfFilename,
  reservationSlipPdfHref,
  storedReservationGuestEmail,
} from "./staff-reservation-slip";
import { buildStayReceiptEmailCopy } from "./staff-reservation-slip-email";
import { buildReservationSlipPdf } from "./staff-reservation-slip-pdf";

const settings = {
  propertyName: "Kamala's Boutique Guesthouse",
  propertyTagline: "Chiang Mai Old City",
  contactEmail: "bookings@kamalaguesthouse.com",
  contactPhone: "+66986494996",
  addressLine: "2/7 Tha Phae Rd Soi 6",
  checkInFrom: "3:00 pm",
  checkInUntil: "8:00 pm",
  quietHours: "10:00 pm",
  currency: "thb",
  allowPayOnArrival: false,
  houseRules: [],
  cancellationPolicy: "",
  privacyPolicy: "",
  termsSummary: "",
  lineUrl: null,
  whatsappUrl: null,
  facebookUrl: null,
  tiktokUrl: null,
  promptPayId: null,
  bankName: null,
  accountName: null,
  accountNumber: null,
  calendarColors: {
    available: "#bbf7d0",
    closed: "#fecaca",
    booking: "#fef08a",
    soldOut: "#fdba74",
  },
  heroImageUrl: null,
  showRoomPhotosOnGallery: true,
  source: "defaults",
} as PropertySettings;

function websiteBooking(
  partial: Partial<StaffBooking> = {},
): StaffBooking {
  return {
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
    contact: "mali@example.com",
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
    staffNote: "Do not print this staff note",
    roomUnitId: "unit-113",
    roomNumber: "113",
    bedSetup: "twin",
    bankTransferClaimed: false,
    stripePaymentIntentId: "pi_123",
    paymentCollectedVia: "stripe",
    ...partial,
  };
}

function channelBlock(
  partial: Partial<StaffRoomBlock> = {},
): StaffRoomBlock {
  return {
    id: "BBBBBBBB",
    databaseId: "bbbbbbbb-cccc-dddd-eeee-ffffffffffff",
    roomId: "garden",
    startDate: "2026-12-24",
    endDate: "2026-12-27",
    reason: "Airbnb",
    staffNote: "",
    guestName: "Noah Chen",
    guestEmail: "noah@example.com",
    guestPhone: "0890001111",
    bookingSource: "airbnb",
    channelLabel: "Airbnb",
    roomUnitId: "unit-112",
    roomNumber: "112",
    createdAt: "2026-12-02T04:00:00.000Z",
    ...partial,
  };
}

describe("reservation slip", () => {
  it("builds hrefs and a download filename from the confirmation code", () => {
    assert.equal(parseReservationSlipKind("website"), "website");
    assert.equal(parseReservationSlipKind("channel"), "channel");
    assert.equal(parseReservationSlipKind("closure"), null);
    assert.equal(
      reservationSlipHref("website", "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"),
      "/staff/reservations/slip/website/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    );
    assert.equal(
      reservationSlipPdfHref("channel", "bbbbbbbb-cccc-dddd-eeee-ffffffffffff"),
      "/staff/reservations/slip/channel/bbbbbbbb-cccc-dddd-eeee-ffffffffffff/pdf",
    );
    assert.equal(
      reservationSlipPdfFilename("AAAAAAAA"),
      "kamala-receipt-AAAAAAAA.pdf",
    );
  });

  it("uses stored website guest, dates, room, and payment on the slip", () => {
    const slip = buildWebsiteReservationSlip({
      booking: websiteBooking(),
      settings,
      issuedOn: "2026-12-24",
    });
    assert.ok(slip);
    assert.equal(slip?.guestName, "Mali Srisuk");
    assert.equal(slip?.guestEmail, "mali@example.com");
    assert.equal(
      slip?.lines.find((line) => line.label === "Room")?.value,
      "Superior Double or Twin Room · #113",
    );
    assert.equal(
      slip?.lines.find((line) => line.label === "Check-in")?.value.includes("24"),
      true,
    );
    assert.equal(slip?.stayTotalLabel, "1,800 THB");
    assert.equal(slip?.amountPaidLabel, "1,800 THB");
    assert.equal(slip?.paymentLabel, "Paid · Stripe");
    assert.equal(
      slip?.lines.some((line) => line.value.includes("staff note")),
      false,
    );
  });

  it("keeps unpaid and zero-price website stays honest", () => {
    const unpaid = buildWebsiteReservationSlip({
      booking: websiteBooking({
        depositPaid: false,
        stripePaymentIntentId: null,
        paymentCollectedVia: null,
        estimatedTotal: 1400,
        depositAmount: 1400,
      }),
      settings,
      issuedOn: "2026-12-24",
    });
    assert.equal(unpaid?.paymentLabel, "Unpaid");
    assert.equal(unpaid?.amountPaidLabel, null);
    assert.equal(unpaid?.stayTotalLabel, "1,400 THB");

    const free = buildWebsiteReservationSlip({
      booking: websiteBooking({
        estimatedTotal: 0,
        depositAmount: 0,
        depositPaid: false,
        stripePaymentIntentId: null,
        paymentCollectedVia: null,
      }),
      settings,
      issuedOn: "2026-12-24",
    });
    assert.equal(free?.stayTotalLabel, "No charge");
    assert.equal(free?.paymentLabel, "No charge");
  });

  it("does not invent a channel selling price", () => {
    const slip = buildChannelReservationSlip({
      block: channelBlock(),
      roomName: "Deluxe Garden Room",
      settings,
      issuedOn: "2026-12-24",
    });
    assert.ok(slip);
    assert.equal(slip?.guestName, "Noah Chen");
    assert.equal(slip?.guestEmail, "noah@example.com");
    assert.equal(
      slip?.lines.find((line) => line.label === "Room")?.value,
      "Deluxe Garden Room · #112",
    );
    assert.equal(slip?.paymentLabel, "No price recorded");
    assert.equal(slip?.stayTotalLabel, null);
    assert.equal(
      buildChannelReservationSlip({
        block: channelBlock({
          bookingSource: null,
          channelLabel: null,
        }),
        settings,
      }),
      null,
    );
  });

  it("writes a PDF that starts with the PDF header", async () => {
    const slip = buildWebsiteReservationSlip({
      booking: websiteBooking({ guest: "มาลี" }),
      settings,
      issuedOn: "2026-12-24",
    });
    assert.ok(slip);
    const bytes = await buildReservationSlipPdf(slip!);
    const header = Buffer.from(bytes.slice(0, 5)).toString("utf8");
    assert.equal(header, "%PDF-");
    assert.ok(bytes.byteLength > 500);
  });

  it("treats blank and walk-in placeholders as no guest email", () => {
    assert.equal(storedReservationGuestEmail("mali@example.com"), "mali@example.com");
    assert.equal(storedReservationGuestEmail("  "), null);
    assert.equal(storedReservationGuestEmail("walk-in@kamala.local"), null);
    assert.equal(
      buildWebsiteReservationSlip({
        booking: websiteBooking({ contact: "walk-in@kamala.local" }),
        settings,
      })?.guestEmail,
      null,
    );
    assert.equal(
      buildChannelReservationSlip({
        block: channelBlock({ guestEmail: "" }),
        settings,
      })?.guestEmail,
      null,
    );
  });

  it("puts the same receipt fields in the guest email", () => {
    const website = buildWebsiteReservationSlip({
      booking: websiteBooking(),
      settings,
      issuedOn: "2026-12-24",
    });
    assert.ok(website);
    const websiteCopy = buildStayReceiptEmailCopy(website!);
    assert.equal(websiteCopy?.to, "mali@example.com");
    assert.match(websiteCopy?.text ?? "", /Mali Srisuk/);
    assert.match(websiteCopy?.text ?? "", /Superior Double or Twin Room · #113/);
    assert.match(websiteCopy?.text ?? "", /Paid · Stripe/);
    assert.match(websiteCopy?.html ?? "", /1,800 THB/);

    const channel = buildChannelReservationSlip({
      block: channelBlock(),
      roomName: "Deluxe Garden Room",
      settings,
      issuedOn: "2026-12-24",
    });
    const channelCopy = buildStayReceiptEmailCopy(channel!);
    assert.match(channelCopy?.text ?? "", /No price recorded/);
    assert.equal(channelCopy?.text.includes("Stay total"), false);

    const walkIn = buildWebsiteReservationSlip({
      booking: websiteBooking({ contact: "walk-in@kamala.local" }),
      settings,
    });
    assert.equal(buildStayReceiptEmailCopy(walkIn!), null);
  });
});
