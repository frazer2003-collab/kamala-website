import { rooms as catalogRooms, type Room } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { formatRoomEssentials, formatRoomOutlookDetails } from "@/lib/room-essentials";

type RoomDisplay = {
  name: string;
  shortName: string;
  summary: string;
  amenities: string[];
  sleeps: string;
  essentials: string;
  outlookDetails: string;
};

type RoomCopy = {
  name: string;
  shortName: string;
  summary: string;
  amenities?: string[];
  sleeps: string;
  essentials: string;
  outlookDetails: string;
  outlook?: string;
};

const AMENITY_TH: Record<string, string> = {
  "Air conditioning": "เครื่องปรับอากาศ",
  "Free Wi-Fi": "ไวไฟฟรี",
  "Private bathroom": "ห้องน้ำในตัว",
  "King or twin beds": "เตียงคิงหรือทวิน",
  "Cable TV": "ทีวีเคเบิล",
  Safe: "ตู้เซฟ",
  Desk: "โต๊ะทำงาน",
  "Breakfast included": "รวมอาหารเช้า",
  "King bed": "เตียงคิง",
  "Private balcony": "ระเบียงส่วนตัว",
  Refrigerator: "ตู้เย็น",
  "Four single beds": "เตียงเดี่ยวสี่หลัง",
  "Family bedding": "ที่นอนสำหรับครอบครัว",
  "Hot shower": "ฝักบัวน้ำอุ่น",
  "Hair dryer": "ไดร์เป่าผม",
  Shampoo: "แชมพู",
  Conditioner: "ครีมนวดผม",
  "Shower gel & cap": "เจลอาบน้ำและหมวกคลุมผม",
  "Cotton bud": "คอตตอนบัด",
  Towels: "ผ้าขนหนู",
  "Black out curtains": "ผ้าม่านกันแสง",
  "Safety box": "ตู้เซฟ",
  "Free water": "น้ำดื่มฟรี",
  Fridge: "ตู้เย็น",
  Kettle: "กาต้มน้ำ",
  "Working Desk": "โต๊ะทำงาน",
  Hangers: "ไม้แขวนเสื้อ",
  Wardrobe: "ตู้เสื้อผ้า",
  Slippers: "รองเท้าแตะ",
  "Bed linen cotton": "ผ้าปูที่นอนผ้าฝ้าย",
  "Extension cable": "ปลั๊กพ่วง",
};

const OUTLOOK_TH: Record<string, string> = {
  "king or twin": "เตียงคิงหรือทวิน",
  "king bed": "เตียงคิง",
  "four single beds": "เตียงเดี่ยวสี่หลัง",
  "four single beds with balcony": "เตียงเดี่ยวสี่หลัง พร้อมระเบียง",
  "city view": "วิวเมือง",
  "garden view": "วิวสวน",
  balcony: "ระเบียง",
  "non-smoking": "ห้ามสูบบุหรี่",
  "non smoking": "ห้ามสูบบุหรี่",
  "non smoking.": "ห้ามสูบบุหรี่",
  "ground floor": "ชั้นล่าง",
  "family room": "ห้องครอบครัว",
  "private bathroom": "ห้องน้ำในตัว",
  "fits families": "เหมาะกับครอบครัว",
};

const CATALOG_TH: Record<string, RoomCopy> = {
  courtyard: {
    name: "ห้องซูพีเรียร์ เตียงใหญ่หรือเตียงแฝด",
    shortName: "ซูพีเรียร์",
    summary:
      "ห้องสบาย เดินจากประตูท่าแพเพียงนาทีเดียว มีผ้าม่านกันแสง โต๊ะทำงาน ตู้เซฟ และห้องน้ำในตัวพร้อมฝักบัวและสายชำระ เลือกเตียงคิงหรือทวินได้ สำหรับคู่หรือเพื่อน",
    amenities: [
      "เครื่องปรับอากาศ",
      "ไวไฟฟรี",
      "ห้องน้ำในตัว",
      "เตียงคิงหรือทวิน",
      "ทีวีเคเบิล",
      "ตู้เซฟ",
      "โต๊ะทำงาน",
      "รวมอาหารเช้า",
    ],
    sleeps: "นอนได้ 2 คน",
    essentials: "เตียงคิงหรือทวิน · นอนได้ 2 คน",
    outlookDetails: "33 ตร.ม. · วิวเมือง · ห้ามสูบบุหรี่",
  },
  garden: {
    name: "ห้องดีลักซ์ เตียงใหญ่ พร้อมระเบียง",
    shortName: "ดีลักซ์",
    summary:
      "พื้นที่มากขึ้นสำหรับการพักยาว 45 ตร.ม. มีระเบียงส่วนตัวมองเห็นสวนที่พัก ที่นั่งสองคน ตู้เย็น และห้องน้ำในตัว ห้องเงียบ หันหน้าไปทางต้นไม้เหนือเมืองเก่า",
    amenities: [
      "เครื่องปรับอากาศ",
      "ไวไฟฟรี",
      "ห้องน้ำในตัว",
      "เตียงคิง",
      "ระเบียงส่วนตัว",
      "ตู้เย็น",
      "ทีวีเคเบิล",
      "ตู้เซฟ",
      "รวมอาหารเช้า",
    ],
    sleeps: "นอนได้ 2 คน",
    essentials: "เตียงคิง · นอนได้ 2 คน",
    outlookDetails: "45 ตร.ม. · ระเบียง · วิวสวน",
  },
  loft: {
    name: "ห้องครอบครัว พร้อมระเบียง",
    shortName: "ครอบครัว",
    summary:
      "ห้องที่ใหญ่ที่สุดในบ้าน 70 ตร.ม. มีเตียงเดี่ยวสี่หลัง ระเบียงส่วนตัว และพื้นที่สำหรับครอบครัว ใกล้ประตูท่าแพและถนนคนเดินวันอาทิตย์",
    amenities: [
      "เครื่องปรับอากาศ",
      "ไวไฟฟรี",
      "ห้องน้ำในตัว",
      "เตียงเดี่ยวสี่หลัง",
      "ระเบียงส่วนตัว",
      "ตู้เย็น",
      "ทีวีเคเบิล",
      "ตู้เซฟ",
      "รวมอาหารเช้า",
    ],
    sleeps: "นอนได้ 4 คน",
    essentials: "เตียงเดี่ยวสี่หลัง · นอนได้ 4 คน",
    outlookDetails: "70 ตร.ม. · ระเบียง · เหมาะกับครอบครัว",
  },
  ground: {
    name: "ห้องครอบครัว ชั้นล่าง",
    shortName: "ครอบครัว ชั้นล่าง",
    summary:
      "ห้องครอบครัวชั้นล่าง สำหรับแขกสี่คน มีห้องน้ำในตัว เข้าออกได้โดยไม่ต้องขึ้นบันได เหมาะกับครอบครัวที่มีเด็กเล็กหรือแขกที่ไม่อยากขึ้นบันได",
    amenities: [
      "เครื่องปรับอากาศ",
      "ไวไฟฟรี",
      "ห้องน้ำในตัว",
      "ที่นอนสำหรับครอบครัว",
      "ทีวีเคเบิล",
      "ตู้เซฟ",
      "รวมอาหารเช้า",
    ],
    sleeps: "นอนได้ 4 คน",
    essentials: "ห้องครอบครัว · นอนได้ 4 คน",
    outlookDetails: "ชั้นล่าง · ห้องน้ำในตัว",
  },
};

/** Live guest-site copy stored on the rooms table. */
const LIVE_EN: Record<string, RoomCopy> = {
  courtyard: {
    name: "Superior Double or Twin Room",
    shortName: "Superior Double or Twin Room",
    summary:
      "Private entrance. Choose from Double or Twin bed. There are 1 room on the 1st floor, 2 rooms each on 2nd and 3rd floor (subject to availability). No lift. Window face another building. Suitable for traveler who looking for quiet working room and a good night sleep. Complementary drinks and snack available all day at reception. Always 2 guitars for guest to enjoy. Restaurant and bar is on site. ***Parking- Only motorbike parking available.**** Sunday walking street just across the road. Convenient to 7-11, ATM, Exchange, Boots pharmacy, Aroon (Rai) Thai food, Mc Donald, Starbuck, local craft shops, main bus stop, near Thapae gate and old city.",
    sleeps: "Sleeps 2",
    essentials: "king or twin · Sleeps 2",
    outlookDetails: "33 m² · city view · non-smoking",
    outlook: "33 m² · king or twin · city view · non-smoking",
  },
  garden: {
    name: "Deluxe Double Room with Balcony",
    shortName: "Deluxe Double Room with Balcony",
    summary:
      "Available on 2nd and 3 floor (subject to availability) No lift. Large windows with balcony for chilling out (smoking allowed only on balcony). Private bathroom. Able to add an extra bed for 250 baht per night (on request). Complementary drinks and snack available all day at reception. Always 2 guitars for guest to enjoy. Restaurant and bar is on site. ***Parking- Only motorbike parking available.**** Sunday walking street just across the road. Convenient to 7-11, ATM, Exchange, Boots pharmacy, Aroon (Rai) Thai food, Mc Donald, Starbuck, local craft shops, main bus stop, near Thapae gate and old city.",
    sleeps: "Sleeps 2",
    essentials: "king bed · Sleeps 2",
    outlookDetails: "45 m² · balcony · garden view",
    outlook: "45 m² · king bed · balcony · garden view",
  },
  loft: {
    name: "Family Room with Balcony",
    shortName: "Family Room with Balcony",
    summary:
      "The largest room in the house — 70 m² with four single beds - 3 single beds and 1 extra bed and private balcony. Available only on 3nd floor. No lift. Large windows with balcony for chilling out (smoking allowed only on balcony). Private bathroom. Complementary drinks and snack available all day at reception. Always 2 guitars for guest to enjoy. Restaurant and bar is on site. ***Parking- Only motorbike parking available.**** Sunday walking street just across the road. Convenient to 7-11, ATM, Exchange, Boots pharmacy, Aroon (Rai) Thai food, Mc Donald, Starbuck, local craft shops, main bus stop, near Thapae gate and old city.",
    sleeps: "Sleeps 4",
    essentials: "four single beds with balcony · Sleeps 4",
    outlookDetails: "70 m²",
    outlook: "70 m² · four single beds with balcony",
  },
  ground: {
    name: "Family Room Ground Floor",
    shortName: "Family GF",
    summary:
      "This only room for 4 on ground floor - 2 single beds and 2 extra beds. Next to our coffee shop - easy access in and out as your own living room. Private bathroom. Windows are next to another building. Complementary drinks and snack available all day at reception. Always 2 guitars for guest to enjoy. Restaurant and bar is on site. ***Parking- Only motorbike parking available.**** Sunday walking street just across the road. Convenient to 7-11, ATM, Exchange, Boots pharmacy, Aroon (Rai) Thai food, Mc Donald, Starbuck, local craft shops, main bus stop, near Thapae gate and old city.",
    sleeps: "Sleeps 4",
    essentials: "Sleeps 4",
    outlookDetails: "60 sqm. non smoking.",
    outlook: "60 sqm. non smoking.",
  },
};

const LIVE_TH: Record<string, RoomCopy> = {
  courtyard: {
    name: "ห้องซูพีเรียร์ เตียงคู่หรือเตียงแฝด",
    shortName: "ซูพีเรียร์",
    summary:
      "มีทางเข้าส่วนตัว เลือกเตียงคู่หรือเตียงแฝดได้ มี 1 ห้องที่ชั้น 1 และชั้น 2 กับชั้น 3 มีชั้นละ 2 ห้อง (ขึ้นกับห้องว่าง) ไม่มีลิฟต์ หน้าต่างหันไปอาคารฝั่งตรงข้าม เหมาะกับผู้ที่ต้องการห้องทำงานเงียบและนอนหลับสบาย มีเครื่องดื่มและของว่างที่เคาน์เตอร์ทั้งวัน มีกีตาร์ 2 ตัวให้แขกเล่น มีร้านอาหารและบาร์ในที่พัก ที่จอดมีเฉพาะมอเตอร์ไซค์ ถนนคนเดินวันอาทิตย์อยู่ตรงข้าม สะดวกไปเซเว่น อีเลฟเว่น ตู้เอทีเอ็ม ร้านแลกเงิน บู๊ทส์ อาหารไทยอรุณ แมคโดนัลด์ สตาร์บัคส์ ร้านงานคราฟต์ท้องถิ่น ป้ายรถเมล์หลัก ใกล้ประตูท่าแพและเมืองเก่า",
    sleeps: "นอนได้ 2 คน",
    essentials: "เตียงคิงหรือทวิน · นอนได้ 2 คน",
    outlookDetails: "33 ตร.ม. · วิวเมือง · ห้ามสูบบุหรี่",
  },
  garden: {
    name: "ห้องดีลักซ์ เตียงใหญ่ พร้อมระเบียง",
    shortName: "ดีลักซ์",
    summary:
      "อยู่ชั้น 2 และชั้น 3 (ขึ้นกับห้องว่าง) ไม่มีลิฟต์ หน้าต่างบานใหญ่พร้อมระเบียงให้นั่งพัก สูบบุหรี่ได้เฉพาะที่ระเบียง มีห้องน้ำในตัว เพิ่มเตียงเสริมได้ คืนละ 250 บาท (เมื่อแจ้งล่วงหน้า) มีเครื่องดื่มและของว่างที่เคาน์เตอร์ทั้งวัน มีกีตาร์ 2 ตัวให้แขกเล่น มีร้านอาหารและบาร์ในที่พัก ที่จอดมีเฉพาะมอเตอร์ไซค์ ถนนคนเดินวันอาทิตย์อยู่ตรงข้าม สะดวกไปเซเว่น อีเลฟเว่น ตู้เอทีเอ็ม ร้านแลกเงิน บู๊ทส์ อาหารไทยอรุณ แมคโดนัลด์ สตาร์บัคส์ ร้านงานคราฟต์ท้องถิ่น ป้ายรถเมล์หลัก ใกล้ประตูท่าแพและเมืองเก่า",
    sleeps: "นอนได้ 2 คน",
    essentials: "เตียงคิง · นอนได้ 2 คน",
    outlookDetails: "45 ตร.ม. · ระเบียง · วิวสวน",
  },
  loft: {
    name: "ห้องครอบครัว พร้อมระเบียง",
    shortName: "ครอบครัว",
    summary:
      "ห้องที่ใหญ่ที่สุดในบ้าน 70 ตร.ม. มีเตียงเดี่ยวสี่หลัง คือเตียงเดี่ยว 3 หลังและเตียงเสริม 1 หลัง พร้อมระเบียงส่วนตัว อยู่ได้เฉพาะชั้น 3 ไม่มีลิฟต์ หน้าต่างบานใหญ่พร้อมระเบียงให้นั่งพัก สูบบุหรี่ได้เฉพาะที่ระเบียง มีห้องน้ำในตัว มีเครื่องดื่มและของว่างที่เคาน์เตอร์ทั้งวัน มีกีตาร์ 2 ตัวให้แขกเล่น มีร้านอาหารและบาร์ในที่พัก ที่จอดมีเฉพาะมอเตอร์ไซค์ ถนนคนเดินวันอาทิตย์อยู่ตรงข้าม สะดวกไปเซเว่น อีเลฟเว่น ตู้เอทีเอ็ม ร้านแลกเงิน บู๊ทส์ อาหารไทยอรุณ แมคโดนัลด์ สตาร์บัคส์ ร้านงานคราฟต์ท้องถิ่น ป้ายรถเมล์หลัก ใกล้ประตูท่าแพและเมืองเก่า",
    sleeps: "นอนได้ 4 คน",
    essentials: "เตียงเดี่ยวสี่หลัง พร้อมระเบียง · นอนได้ 4 คน",
    outlookDetails: "70 ตร.ม.",
  },
  ground: {
    name: "ห้องครอบครัว ชั้นล่าง",
    shortName: "ครอบครัว ชั้นล่าง",
    summary:
      "ห้องเดียวสำหรับ 4 คนที่ชั้นล่าง มีเตียงเดี่ยว 2 หลังและเตียงเสริม 2 หลัง ติดร้านกาแฟ เข้าออกง่ายเหมือนห้องนั่งเล่นของตัวเอง มีห้องน้ำในตัว หน้าต่างติดอาคารฝั่งข้าง มีเครื่องดื่มและของว่างที่เคาน์เตอร์ทั้งวัน มีกีตาร์ 2 ตัวให้แขกเล่น มีร้านอาหารและบาร์ในที่พัก ที่จอดมีเฉพาะมอเตอร์ไซค์ ถนนคนเดินวันอาทิตย์อยู่ตรงข้าม สะดวกไปเซเว่น อีเลฟเว่น ตู้เอทีเอ็ม ร้านแลกเงิน บู๊ทส์ อาหารไทยอรุณ แมคโดนัลด์ สตาร์บัคส์ ร้านงานคราฟต์ท้องถิ่น ป้ายรถเมล์หลัก ใกล้ประตูท่าแพและเมืองเก่า",
    sleeps: "นอนได้ 4 คน",
    essentials: "นอนได้ 4 คน",
    outlookDetails: "60 ตร.ม. · ห้ามสูบบุหรี่",
  },
};

function englishRoom(room: Room) {
  return catalogRooms.find((entry) => entry.id === room.id);
}

export function normalizeGuestCopy(value: string) {
  return value
    .replace(/\s+/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/\s+\./g, ".")
    .trim();
}

function matchesKnown(stored: string, known: Array<string | undefined>) {
  const needle = normalizeGuestCopy(stored);
  return known.some((value) => value != null && normalizeGuestCopy(value) === needle);
}

function translateAmenities(amenities: string[]) {
  return amenities.map((amenity) => AMENITY_TH[amenity] ?? amenity);
}

export function translateRoomSleeps(sleeps: string, locale: Locale) {
  if (locale !== "th") {
    return sleeps;
  }
  const count = sleeps.match(/(\d+)/)?.[1];
  if (count && /sleeps/i.test(sleeps)) {
    return `นอนได้ ${count} คน`;
  }
  return sleeps;
}

function translateOutlookPart(part: string) {
  const trimmed = part.trim();
  const sqm = trimmed.match(/^(\d+)\s*(?:sqm\.?|m²|m2)$/i);
  if (sqm) {
    return `${sqm[1]} ตร.ม.`;
  }
  return OUTLOOK_TH[trimmed.toLowerCase()] ?? OUTLOOK_TH[trimmed] ?? trimmed;
}

function translateOutlookText(outlook: string) {
  return outlook
    .split(/[·•]/)
    .map((part) => translateOutlookPart(part))
    .filter(Boolean)
    .join(" · ");
}

function pickThaiCopy(room: Room): { catalog?: RoomCopy; live?: RoomCopy; source?: Room } {
  return {
    catalog: CATALOG_TH[room.id],
    live: LIVE_TH[room.id],
    source: englishRoom(room),
  };
}

/** Guest-facing room words. Known catalog or live copy switches to Thai; staff-edited text stays as stored. */
export function guestRoomDisplay(room: Room, locale: Locale): RoomDisplay {
  if (locale !== "th") {
    return {
      name: room.name,
      shortName: room.shortName,
      summary: room.summary,
      amenities: room.amenities,
      sleeps: room.sleeps,
      essentials: formatRoomEssentials(room),
      outlookDetails: formatRoomOutlookDetails(room),
    };
  }

  const { catalog, live, source } = pickThaiCopy(room);
  const liveEn = LIVE_EN[room.id];
  const thai = live ?? catalog;

  const nameKnown = matchesKnown(room.name, [
    source?.name,
    liveEn?.name,
    catalog?.name,
    live?.name,
  ]);
  const shortKnown = matchesKnown(room.shortName, [
    source?.shortName,
    liveEn?.shortName,
    catalog?.shortName,
    live?.shortName,
  ]);
  const summaryKnown = matchesKnown(room.summary, [
    source?.summary,
    liveEn?.summary,
    catalog?.summary,
    live?.summary,
  ]);
  const outlookKnown = matchesKnown(room.outlook, [
    source?.outlook,
    liveEn?.outlook,
  ]);

  const summaryThai =
    summaryKnown && source && matchesKnown(room.summary, [source.summary, catalog?.summary])
      ? (catalog?.summary ?? live?.summary ?? room.summary)
      : summaryKnown
        ? (live?.summary ?? catalog?.summary ?? room.summary)
        : room.summary;

  const nameThai = nameKnown
    ? (live?.name ?? catalog?.name ?? room.name)
    : room.name;
  const shortThai = shortKnown
    ? matchesKnown(room.shortName, [source?.shortName, catalog?.shortName])
      ? (catalog?.shortName ?? live?.shortName ?? room.shortName)
      : (live?.shortName ?? catalog?.shortName ?? room.shortName)
    : room.shortName;

  const amenitiesMatchCatalog =
    source &&
    room.amenities.length === source.amenities.length &&
    room.amenities.every((amenity, index) => amenity === source.amenities[index]);

  return {
    name: nameThai,
    shortName: shortThai,
    summary: summaryThai,
    amenities:
      amenitiesMatchCatalog && catalog?.amenities
        ? catalog.amenities
        : translateAmenities(room.amenities),
    sleeps: translateRoomSleeps(room.sleeps, locale),
    essentials: outlookKnown
      ? (matchesKnown(room.outlook, [source?.outlook])
          ? (catalog?.essentials ?? live?.essentials)
          : (live?.essentials ?? catalog?.essentials)) ??
        translateOutlookText(formatRoomEssentials({ ...room, sleeps: room.sleeps }))
      : translateOutlookText(
          formatRoomEssentials({
            outlook: room.outlook,
            sleeps: translateRoomSleeps(room.sleeps, locale),
          }),
        ).replace(/Sleeps (\d+)/, "นอนได้ $1 คน"),
    outlookDetails: outlookKnown
      ? (matchesKnown(room.outlook, [source?.outlook])
          ? (catalog?.outlookDetails ?? live?.outlookDetails)
          : (live?.outlookDetails ?? catalog?.outlookDetails)) ??
        translateOutlookText(formatRoomOutlookDetails(room))
      : translateOutlookText(formatRoomOutlookDetails(room)),
  };
}

export function guestRoomName(room: Pick<Room, "id" | "name" | "shortName" | "summary" | "amenities" | "sleeps" | "outlook">, locale: Locale) {
  return guestRoomDisplay(room as Room, locale).name;
}
