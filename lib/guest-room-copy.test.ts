import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rooms } from "./content";
import { guestRoomDisplay } from "./guest-room-copy";
import { guestTourDisplay } from "./guest-tour-copy";
import { sampleTours } from "./content";
import {
  localizeGuestClock,
  localizeGuestPolicy,
  localizeGuestVisibleMessage,
  localizeHouseRule,
} from "./guest-site-copy";

const liveSuperior = {
  ...rooms[0],
  name: "Superior Double or Twin Room",
  shortName: "Superior Double or Twin Room",
  sleeps: "Sleeps 2",
  outlook: "33 m² · king or twin · city view · non-smoking",
  summary:
    "Private entrance.   Choose from Double or Twin bed.  There are 1 room on the 1st floor ,   2 rooms  each on 2nd and 3rd floor  (subject to availability).  No lift.   Window face another building.  Suitable for traveler who looking for quiet working room and a good night sleep.  Complementary drinks and snack available all day at reception. Always 2 guitars for guest to enjoy.    Restaurant and bar is on site.\r\n***Parking- Only motorbike parking available.****\r\n\r\nSunday walking street just across the road. Convenient to 7-11, ATM, Exchange, Boots pharmacy, Aroon (Rai) Thai food, Mc Donald, Starbuck, local craft shops,  main bus stop, near Thapae gate and old city.",
  amenities: [
    "Free Wi-Fi",
    "Private bathroom",
    "Hot shower",
    "Hair dryer",
    "Shampoo",
    "Conditioner",
    "Shower gel & cap",
    "Cotton bud",
    "Towels",
    "Air conditioning",
    "Black out curtains",
    "Cable TV",
    "Safety box",
    "Free water",
    "Fridge",
    "Kettle",
    "Working Desk",
    "Hangers",
    "Wardrobe",
    "Slippers",
    "Bed linen cotton",
    "Extension cable",
  ],
};

describe("guest room copy", () => {
  it("translates catalog room descriptions", () => {
    const room = rooms.find((entry) => entry.id === "courtyard");
    assert.ok(room);
    const thai = guestRoomDisplay(room, "th");
    assert.notEqual(thai.summary, room.summary);
    assert.match(thai.summary, /ประตูท่าแพ/);
    assert.equal(guestRoomDisplay(room, "en").summary, room.summary);
  });

  it("translates live stored room descriptions, amenities, and outlook", () => {
    const thai = guestRoomDisplay(liveSuperior, "th");
    assert.match(thai.name, /ซูพีเรียร์/);
    assert.match(thai.summary, /ทางเข้าส่วนตัว/);
    assert.equal(thai.sleeps, "นอนได้ 2 คน");
    assert.match(thai.outlookDetails, /วิวเมือง/);
    assert.ok(thai.amenities.includes("ฝักบัวน้ำอุ่น"));
    assert.ok(thai.amenities.includes("ผ้าม่านกันแสง"));
  });

  it("keeps staff-edited summaries in the stored language", () => {
    const edited = { ...liveSuperior, summary: "A brand new host description." };
    assert.equal(guestRoomDisplay(edited, "th").summary, "A brand new host description.");
  });
});

describe("guest tour and policy copy", () => {
  it("translates known tour cards", () => {
    const tour = sampleTours.find((entry) => entry.title === "Old City temples walk");
    assert.ok(tour);
    const thai = guestTourDisplay(tour, "th");
    assert.notEqual(thai.title, tour.title);
    assert.notEqual(thai.summary, tour.summary);
    assert.equal(thai.durationLabel, "3 ชั่วโมง");
  });

  it("translates live house rules and policy pages", () => {
    assert.match(localizeHouseRule("Check-in is from 2 pm to 11 pm.", "th"), /เช็คอิน/);
    assert.match(localizeHouseRule("Check-in is from 2 pm to 11 pm.", "th"), /14:00/);
    assert.equal(localizeGuestClock("2.00 pm", "th"), "14:00 น.");
    assert.equal(localizeGuestClock("10:00 pm", "en"), "10:00 pm");
    assert.equal(
      localizeGuestVisibleMessage("Please enter the guest name.", "th"),
      "กรุณาใส่ชื่อแขก",
    );
    assert.match(localizeHouseRule("Luggage storage is free.", "th"), /กระเป๋า/);
    assert.match(
      localizeGuestPolicy(
        "Cancel more than 3 days before check-in for a full refund of your payment. Bank and card processing fees are deducted from the refunded amount. Within 3 days of check-in, the first night is non-refundable.",
        "th",
      ),
      /ยกเลิก/,
    );
  });
});
