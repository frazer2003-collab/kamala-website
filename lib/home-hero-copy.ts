import { localizeGuestClock } from "@/lib/guest-site-copy";
import type { Locale } from "@/lib/i18n";
import {
  THA_PHAE_ABOUT_HEADING,
  THA_PHAE_BOOKING_HEADING,
  THA_PHAE_PRIMARY_HEADLINE,
  THA_PHAE_ROOMS_HEADING,
  THAE_PHAE_GATE_NAME,
  buildThaPhaeHeroLede,
  buildThaPhaeStayStoryLede,
  isThaPhaeSeoContext,
} from "@/lib/tha-phae-seo";

function looksLikeStreetPart(part: string): boolean {
  return /^\d/.test(part) || /\b(soi|road|rd\.?|street|st\.?|lane|ave\.?)\b/i.test(part);
}

function looksLikeVenueName(part: string, propertyName: string): boolean {
  const lower = part.toLowerCase();
  const nameLower = propertyName.trim().toLowerCase();

  if (nameLower.length >= 4 && lower.includes(nameLower.slice(0, Math.min(10, nameLower.length)))) {
    return true;
  }

  return /\b(guest\s*house|guesthouse|boutique|hotel|resort|hostel|villa)\b/i.test(part);
}

export function getGuesthouseLocationLabel(
  addressLine: string | null,
  propertyName: string,
): string {
  if (!addressLine?.trim()) {
    return propertyName;
  }

  const parts = addressLine
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const geographic = parts.filter(
    (part) => !looksLikeStreetPart(part) && !looksLikeVenueName(part, propertyName),
  );

  if (geographic.length === 0) {
    return parts.slice(-2).join(", ") || propertyName;
  }

  const tail = geographic.slice(-2);
  if (
    tail.length === 2 &&
    /district$/i.test(tail[0]) &&
    !/district$/i.test(tail[1])
  ) {
    return tail[1].replace(/\s+\d{4,6}$/, "").trim() || tail[1];
  }

  return tail.join(", ") || propertyName;
}

/** True only for coastal geography — not when "Kamala" appears in the property name alone. */
export function isCoastalLocation(locationLabel: string): boolean {
  const lower = locationLabel.toLowerCase();

  if (lower.includes("phuket") || lower.includes("krabi") || lower.includes("beach")) {
    return true;
  }

  if (lower.includes("kamala") && lower.includes("phuket")) {
    return true;
  }

  return /\bkoh[\s-]?\w+/i.test(locationLabel);
}

export function isChiangMaiLocation(locationLabel: string): boolean {
  return locationLabel.toLowerCase().includes("chiang mai");
}

export function isNearThaPhaeGate(addressLine: string | null): boolean {
  return /thae?\s*ph?ae/i.test(addressLine ?? "");
}

export function buildRoomsSectionHeading(
  hasStayDates: boolean,
  stayDateLabel: string | null,
  addressLine: string | null,
  locale: Locale = "en",
): string {
  if (locale === "th") {
    if (hasStayDates && stayDateLabel) {
      return `ห้องพักสำหรับ ${stayDateLabel}`;
    }

    if (isNearThaPhaeGate(addressLine)) {
      return "ห้องพักใกล้ประตูท่าแพ";
    }

    return "เลือกห้องพัก";
  }

  if (hasStayDates && stayDateLabel) {
    return `Rooms for ${stayDateLabel}`;
  }

  if (isNearThaPhaeGate(addressLine)) {
    return THA_PHAE_ROOMS_HEADING;
  }

  return "Choose your room";
}

export function buildBookingSectionHeading(
  addressLine: string | null,
  locale: Locale = "en",
): string {
  if (locale === "th") {
    return isNearThaPhaeGate(addressLine)
      ? "จองที่พักใกล้ประตูท่าแพ"
      : "จองห้องพัก";
  }

  if (isNearThaPhaeGate(addressLine)) {
    return THA_PHAE_BOOKING_HEADING;
  }

  return "Book your room";
}

export function buildAtmosphereHeadline(
  locationLabel: string,
  propertyName: string,
  addressLine: string | null = null,
  locale: Locale = "en",
): string {
  const place =
    locationLabel.toLowerCase() === propertyName.toLowerCase()
      ? propertyName
      : locationLabel;

  if (locale === "th") {
    if (isCoastalLocation(locationLabel)) {
      return `พักใต้ร่มมะพร้าวที่ ${place}`;
    }

    if (isChiangMaiLocation(locationLabel)) {
      return "เกสต์เฮาส์สวนในเมืองเก่าเชียงใหม่";
    }

    return `ที่พักเงียบสงบใน ${place}`;
  }

  if (isCoastalLocation(locationLabel)) {
    return `Sleep under the palms in ${place}.`;
  }

  if (isChiangMaiLocation(locationLabel)) {
    return THA_PHAE_PRIMARY_HEADLINE;
  }

  return `A calm stay in ${place}.`;
}

function thaiStayType(typeLabel: string): string {
  if (/guest\s*house|guesthouse/i.test(typeLabel)) {
    return "เกสต์เฮาส์";
  }
  if (/\bhotel\b/i.test(typeLabel)) {
    return "โรงแรม";
  }
  if (/\bresort\b/i.test(typeLabel)) {
    return "รีสอร์ต";
  }
  if (/\bhostel\b/i.test(typeLabel)) {
    return "โฮสเทล";
  }
  if (/\bvilla\b/i.test(typeLabel)) {
    return "วิลลา";
  }
  return "เกสต์เฮาส์";
}

function isPropertyTypeTagline(tagline: string): boolean {
  return /\b(guest\s*house|guesthouse|boutique|hotel|hostel|resort|villa)\b/i.test(
    tagline,
  );
}

export function buildAtmosphereLede(
  locationLabel: string,
  propertyTagline: string,
  addressLine: string | null = null,
  locale: Locale = "en",
): string {
  const tagline = propertyTagline.trim();
  const typeLabel =
    tagline && isPropertyTypeTagline(tagline) ? tagline.toLowerCase() : "guesthouse";

  if (locale === "th") {
    const thaiType = thaiStayType(typeLabel);
    if (isCoastalLocation(locationLabel)) {
      return `${thaiType}ที่ดูแลโดยครอบครัวใน ${locationLabel} ห้องพักสวน เดินไปชายหาดได้สบาย จองบนเว็บไซต์นี้`;
    }

    if (isChiangMaiLocation(locationLabel) && isNearThaPhaeGate(addressLine)) {
      return "อยู่หน้าประตูท่าแพ ตรงข้ามถนนคนเดินวันอาทิตย์ ครอบครัวดูแลเกสต์เฮาส์เชียงใหม่แห่งนี้";
    }

    if (isChiangMaiLocation(locationLabel)) {
      return "เกสต์เฮาส์ครอบครัวในเมืองเก่าเชียงใหม่ จองตรงบนเว็บไซต์นี้";
    }

    return `${thaiType}ที่ดูแลโดยครอบครัวใน ${locationLabel} ห้องพักสวน จองบนเว็บไซต์นี้`;
  }

  if (isCoastalLocation(locationLabel)) {
    return `A family-run ${typeLabel} in ${locationLabel}. Garden rooms and an easy walk to the beach — reserve on this website.`;
  }

  if (isChiangMaiLocation(locationLabel) && isNearThaPhaeGate(addressLine)) {
    return buildThaPhaeHeroLede();
  }

  if (isChiangMaiLocation(locationLabel)) {
    return `A family-run Chiang Mai guesthouse in the Old City — reserve on this website.`;
  }

  return `A family-run ${typeLabel} in ${locationLabel}. Garden rooms — reserve on this website.`;
}

export function buildStayStoryHeading(
  locationLabel: string,
  addressLine: string | null = null,
  locale: Locale = "en",
): string {
  if (locale === "th") {
    if (isChiangMaiLocation(locationLabel) && isNearThaPhaeGate(addressLine)) {
      return "บ้านหลังนี้ดูแลอย่างไร";
    }

    if (isChiangMaiLocation(locationLabel)) {
      return "เกสต์เฮาส์ครอบครัวในเมืองเก่าเชียงใหม่";
    }

    return `โรงแรมและเกสต์เฮาส์สวนใน ${locationLabel}`;
  }

  if (isChiangMaiLocation(locationLabel) && isNearThaPhaeGate(addressLine)) {
    return THA_PHAE_ABOUT_HEADING;
  }

  if (isChiangMaiLocation(locationLabel)) {
    return "A family-run guesthouse in Chiang Mai Old City";
  }

  return `A garden hotel and guesthouse in ${locationLabel}`;
}

export function buildStayStoryLede(
  propertyName: string,
  locationLabel: string,
  addressLine: string | null,
  locale: Locale = "en",
): string {
  if (locale === "th") {
    const atmosphereLine = buildStayStoryAtmosphereLine(locationLabel, locale);
    if (isChiangMaiLocation(locationLabel) && isNearThaPhaeGate(addressLine)) {
      return `${propertyName} เป็นเกสต์เฮาส์สไตล์ไทยดั้งเดิมที่ดูแลโดยครอบครัว ห้องไม้ล้อมรอบสวนในเมืองเก่าเชียงใหม่ อยู่ตรงข้ามถนนคนเดินวันอาทิตย์ ประตูท่าแพอยู่ห่างประมาณ 100 เมตร เดินประมาณ 2 นาที เซเว่น อีเลฟเว่น ตู้เอทีเอ็ม บู๊ทส์ แมคโดนัลด์ และสตาร์บัคส์อยู่ไม่กี่ก้าวจากประตู สะพานนวรัฐและตลาดกลางคืนอยู่ห่างประมาณ 6 นาที`;
    }

    if (isChiangMaiLocation(locationLabel)) {
      return `${propertyName} ดูแลโดยครอบครัว ห้องไม้ล้อมรอบสวนในเมืองเก่าเชียงใหม่ ${atmosphereLine}`;
    }

    if (isCoastalLocation(locationLabel)) {
      return `${propertyName} ดูแลโดยครอบครัว ห้องไม้ล้อมรอบสวนเขตร้อนใน ${locationLabel} ไม่ใช่บล็อกรีสอร์ต ${atmosphereLine}`;
    }

    return `${propertyName} ดูแลโดยครอบครัว ห้องไม้ล้อมรอบสวนใน ${locationLabel} ไม่ใช่บล็อกรีสอร์ต ${atmosphereLine}`;
  }

  if (isChiangMaiLocation(locationLabel) && isNearThaPhaeGate(addressLine)) {
    return buildThaPhaeStayStoryLede(propertyName);
  }

  const atmosphereLine = buildStayStoryAtmosphereLine(locationLabel);

  if (isChiangMaiLocation(locationLabel)) {
    return `${propertyName} is family-run: wooden rooms around a courtyard garden in Chiang Mai Old City. ${atmosphereLine}`;
  }

  if (isCoastalLocation(locationLabel)) {
    return `${propertyName} is family-run — wooden rooms around a tropical garden in ${locationLabel}, not a resort block. ${atmosphereLine}`;
  }

  return `${propertyName} is family-run — wooden rooms around a garden in ${locationLabel}, not a resort block. ${atmosphereLine}`;
}

export function buildMetadataNearbyNote(
  locationLabel: string,
  addressLine: string | null,
): string {
  if (isCoastalLocation(locationLabel)) {
    return "Garden rooms a short walk from the beach.";
  }

  if (isChiangMaiLocation(locationLabel)) {
    return isThaPhaeSeoContext(locationLabel, addressLine) ||
      isNearThaPhaeGate(addressLine)
      ? `Near ${THAE_PHAE_GATE_NAME} and Chiang Mai Old City.`
      : "In Chiang Mai Old City.";
  }

  return "Garden rooms in a quiet neighborhood.";
}

export function buildRoomsSectionSubhead(
  roomCount: number,
  addressLine: string | null = null,
  hasStayDates = false,
  locale: Locale = "en",
): string {
  if (locale === "th") {
    const types = roomCount === 1 ? "1 ประเภทห้อง" : `${roomCount} ประเภทห้อง`;
    let location = types;
    if (addressLine && isNearThaPhaeGate(addressLine)) {
      location = `${types}ใกล้ประตูท่าแพ`;
    } else if (addressLine && /chiang\s*mai/i.test(addressLine)) {
      location = `${types}ในเมืองเก่าเชียงใหม่`;
    }

    if (hasStayDates) {
      return `${location} เลือกห้องได้เลย แบบฟอร์มจองอยู่ด้านล่าง`;
    }

    return location;
  }

  const types = roomCount === 1 ? "1 room type" : `${roomCount} room types`;
  let location = types;

  if (addressLine && isNearThaPhaeGate(addressLine)) {
    location = `${types} near ${THAE_PHAE_GATE_NAME}`;
  } else if (addressLine && /chiang\s*mai/i.test(addressLine)) {
    location = `${types} in Chiang Mai Old City`;
  }

  if (hasStayDates) {
    return `${location} — pick a room; the reservation form opens below.`;
  }

  return location;
}

export function buildStayStoryCheckInDetails(
  houseRules: string[],
  checkInFrom: string,
  checkInUntil: string,
  locale: Locale = "en",
): string {
  if (locale === "th") {
    return `เช็คอินตั้งแต่ ${localizeGuestClock(checkInFrom, locale)} ถึง ${localizeGuestClock(checkInUntil, locale)} หลังจองห้อง เราจะส่งรายละเอียดการเข้าพักให้`;
  }

  const checkInRule = houseRules.find((rule) => /^check[\s-]?in/i.test(rule.trim()));

  const checkInLine = checkInRule
    ? checkInRule.trim().replace(/\.+$/, "")
    : `Check-in is from ${checkInFrom} to ${checkInUntil}`;

  return `${checkInLine}. After you reserve a room, we send arrival details.`;
}

export function buildStayStoryAtmosphereLine(
  locationLabel: string,
  locale: Locale = "en",
): string {
  if (locale === "th") {
    if (isCoastalLocation(locationLabel)) {
      return "แขกมาเพราะความเงียบ แสงเช้าลอดมะพร้าว และพนักงานที่อยู่ใกล้บ้านจริงๆ";
    }

    if (isChiangMaiLocation(locationLabel)) {
      return "แขกมาเพราะลานสวนร่มรื่น จังหวะช้าของเมืองเก่า และพนักงานที่อยู่ใกล้บ้านจริงๆ";
    }

    return "แขกมาเพราะสวนเงียบ เช้าที่ไม่เร่งรีบ และพนักงานที่อยู่ใกล้บ้านจริงๆ";
  }

  if (isCoastalLocation(locationLabel)) {
    return "Guests come for the quiet, the morning light through the palms, and staff who actually live nearby.";
  }

  if (isChiangMaiLocation(locationLabel)) {
    return "Guests come for the shady courtyard, the slower old-city rhythm, and staff who actually live nearby.";
  }

  return "Guests come for the quiet garden, unhurried mornings, and staff who actually live nearby.";
}
