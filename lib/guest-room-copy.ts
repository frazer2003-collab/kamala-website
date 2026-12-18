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
};

const TH_ROOMS: Record<string, RoomDisplay> = {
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

function englishRoom(room: Room) {
  return catalogRooms.find((entry) => entry.id === room.id);
}

function translateAmenities(amenities: string[]) {
  return amenities.map((amenity) => AMENITY_TH[amenity] ?? amenity);
}

/** Guest-facing room words. Known catalog copy switches to Thai; staff-edited text stays as stored. */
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

  const source = englishRoom(room);
  const thai = TH_ROOMS[room.id];
  const matchesCatalog =
    source &&
    thai &&
    (room.name === source.name || room.name === thai.name) &&
    (room.summary === source.summary || room.summary === thai.summary);

  if (matchesCatalog && thai) {
    return thai;
  }

  return {
    name: room.name,
    shortName: room.shortName,
    summary: room.summary,
    amenities: translateAmenities(room.amenities),
    sleeps: room.sleeps,
    essentials: formatRoomEssentials(room),
    outlookDetails: formatRoomOutlookDetails(room),
  };
}
