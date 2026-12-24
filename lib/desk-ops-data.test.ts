import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapCountedItemRows,
  mapLaundryRow,
  mapSellableRows,
  mapTourSaleRow,
  parseTourPaidStatus,
  tourPaymentStatusForPaid,
} from "./desk-ops-data";

describe("desk operations data mapping", () => {
  it("maps counted items and derives on-hand quantity", () => {
    const items = mapCountedItemRows(
      [
        {
          id: "eggs",
          property_id: "kamala",
          name_th: "ไข่",
          name_en: "Eggs",
          unit: "count",
          opening_quantity: 12,
          minimum: 6,
          cost_satang: 0,
          sell_price_satang: 0,
          active: true,
          created_at: "2026-11-01T00:00:00Z",
          updated_at: "2026-11-01T00:00:00Z",
        },
      ],
      [
        {
          counted_item_id: "eggs",
          quantity: 8,
        },
        {
          counted_item_id: "eggs",
          quantity: -3,
        },
      ],
    );

    assert.equal(items[0]?.onHand, 17);
    assert.equal(items[0]?.nameEn, "Eggs");
  });

  it("combines sellables with ingredients and attached laundry", () => {
    const items = mapSellableRows(
      [
        {
          id: "room",
          property_id: "kamala",
          name_th: "ห้อง",
          name_en: "Room",
          category: "room",
          price_satang: 120000,
          cost_satang: 0,
          minimum: 0,
          active: true,
          created_at: "2026-11-01T00:00:00Z",
          updated_at: "2026-11-01T00:00:00Z",
        },
      ],
      [{ sellable_item_id: "room", counted_item_id: "water", quantity: 2 }],
      [{ room_sellable_item_id: "room", laundry_sellable_item_id: "sheets" }],
    );

    assert.deepEqual(items[0]?.ingredients, [
      { countedItemId: "water", quantity: 2 },
    ]);
    assert.deepEqual(items[0]?.attachedLaundryIds, ["sheets"]);
  });

  it("maps laundry rows to camelCase", () => {
    assert.deepEqual(
      mapLaundryRow({
        id: "laundry-1",
        property_id: "kamala",
        name: "Room 4",
        category: "sheets",
        grams: null,
        count: 2,
        lines: [{ key: "pillow_case", quantity: 2 }],
        staff_note: "Two pillowcases",
        email: null,
        recorded_at: "2026-11-07T01:00:00Z",
        received_at: null,
        price_satang: 15000,
        status: "unpaid",
        created_at: "2026-11-07T01:00:00Z",
        updated_at: "2026-11-07T01:00:00Z",
      }),
      {
        id: "laundry-1",
        name: "Room 4",
        category: "sheets",
        grams: null,
        count: 2,
        lines: [{ key: "pillow_case", quantity: 2 }],
        staffNote: "Two pillowcases",
        email: null,
        recordedAt: "2026-11-07T01:00:00Z",
        receivedAt: null,
        priceSatang: 15000,
        status: "unpaid",
        createdAt: "2026-11-07T01:00:00Z",
        updatedAt: "2026-11-07T01:00:00Z",
      },
    );
  });

  it("maps trip paid status, tour cost, and commission", () => {
    const sale = mapTourSaleRow({
      id: "trip-1",
      property_id: "kamala",
      name: "Doi Suthep",
      amount_satang: 150000,
      guests: 2,
      staff_note: null,
      sale_date: "2026-12-24",
      trip_date: "2026-12-24",
      pickup_time: "08:30",
      payment_status: "cash",
      paid_status: "paid",
      tour_cost_satang: 90000,
      commission_satang: 30000,
      guest_name: "Mina",
      guest_phone: null,
      guest_email: null,
      acted_by: "staff",
      created_at: "2026-12-24T01:00:00Z",
      updated_at: "2026-12-24T01:00:00Z",
    });
    assert.equal(sale.paidStatus, "paid");
    assert.equal(sale.tourCostSatang, 90000);
    assert.equal(sale.commissionSatang, 30000);
    assert.equal(parseTourPaidStatus(null, "qr"), "paid");
    assert.equal(parseTourPaidStatus(null, "unpaid"), "unpaid");
    assert.equal(tourPaymentStatusForPaid("unpaid", "cash"), "unpaid");
    assert.equal(tourPaymentStatusForPaid("paid", "unpaid"), "cash");
  });
});
