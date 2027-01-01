import { sampleTours, type Tour } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { normalizeGuestCopy } from "@/lib/guest-room-copy";

type TourDisplay = {
  title: string;
  summary: string;
  durationLabel: string | null;
  priceLabel: string | null;
  linkLabel: string | null;
};

const DURATION_TH: Record<string, string> = {
  "Half day": "ครึ่งวัน",
  "Full day": "เต็มวัน",
  "3 hours": "3 ชั่วโมง",
  "2–3 hours": "2–3 ชั่วโมง",
  "2-3 hours": "2–3 ชั่วโมง",
};

const LINK_TH: Record<string, string> = {
  "Arrange at the front desk": "จัดที่เคาน์เตอร์",
  "Ask the front desk": "ถามที่เคาน์เตอร์",
  Enquire: "สอบถาม",
};

const TOURS_TH: Record<string, { title: string; summary: string }> = {
  "Doi Suthep temple & city views": {
    title: "วัดพระธาตุดอยสุเทพและวิวเมือง",
    summary:
      "ขึ้นบันไดนาควัดพระธาตุดอยสุเทพ วัดบนดอยที่เป็นสัญลักษณ์ของเชียงใหม่ แล้วชมเมืองจากจุดชมวิว ทริปครึ่งวันที่จัดรอบเช็คอินได้ง่าย",
  },
  "Old City temples walk": {
    title: "เดินชมวัดในเมืองเก่า",
    summary:
      "เดินชมพร้อมไกด์ในเมืองเก่าที่มีคูเมืองล้อม วัดเจดีย์หลวง วัดพระสิงห์ และซอยเงียบๆ พร้อมเวลาดื่มกาแฟและฟังเรื่องท้องถิ่นใกล้ประตูท่าแพ",
  },
  "Thai cooking class": {
    title: "เรียนทำอาหารไทย",
    summary:
      "แวะตลาดซื้อสมุนไพรและเครื่องเทศ แล้วทำอาหารเหนือและอาหารกลางแบบคลาสสิกในครัวท้องถิ่น จัดเมนูมังสวิรัติได้ บอกเราตอนจอง",
  },
  "Ethical elephant sanctuary": {
    title: "สถานอนุรักษ์ช้างแบบไม่ขี่",
    summary:
      "เยี่ยมชมแบบไม่ขี่ เน้นสังเกตและดูแลช้าง เตรียมอาหาร เรียนรู้จากควาญ และใช้เวลากับโขลงในป่าด้านนอกเมือง",
  },
  "Doi Inthanon national park": {
    title: "อุทยานแห่งชาติดอยอินทนนท์",
    summary:
      "ยอดเขาที่สูงที่สุดในไทย พระมหาธาตุคู่ เส้นทางป่าสั้นๆ และอากาศเย็นบนดอย ทัวร์หมู่มักรวมอาหารกลางวันและค่าเข้าอุทยาน",
  },
  "Sticky Waterfalls day trip": {
    title: "น้ำตกบัวตอง ทริปหนึ่งวัน",
    summary:
      "ปีนน้ำตกหินปูนบัวตอง เล่นน้ำในแอ่งใส และแวะน้ำพุร้อนใกล้ๆ ระหว่างกลับเชียงใหม่",
  },
  "Night market food walk": {
    title: "เดินชิมอาหารตลาดกลางคืน",
    summary:
      "ชิมอาหารเหนือแถวไนท์บาซาร์หรือถนนคนเดินวันอาทิตย์ ทั้งข้าวซอย ไส้อั่ว และของหวาน กับเจ้าบ้านที่รู้ว่าควรสั่งอะไร",
  },
  "Chiang Rai temples day trip": {
    title: "วัดเชียงราย ทริปหนึ่งวัน",
    summary:
      "วัดร่องขุ่น วัดร่องเสือเต้น และบ้านดำ หนึ่งวันทางเหนือของเชียงใหม่ ทัวร์หมู่มักมีรถรับที่ที่พัก",
  },
};

function translatePriceLabel(label: string) {
  const from = label.match(/^From THB\s*([\d,]+)$/i);
  if (from) {
    return `เริ่มต้น ${from[1]} บาท`;
  }
  return label;
}

function knownEnglishSummary(title: string) {
  return sampleTours.find((tour) => tour.title === title)?.summary;
}

/** Guest-facing tour words. Known titles switch to Thai; staff-edited text stays as stored. */
export function guestTourDisplay(tour: Tour, locale: Locale): TourDisplay {
  if (locale !== "th") {
    return {
      title: tour.title,
      summary: tour.summary,
      durationLabel: tour.durationLabel,
      priceLabel: tour.priceLabel,
      linkLabel: tour.linkLabel,
    };
  }

  const thai = TOURS_TH[tour.title];
  const englishSummary = knownEnglishSummary(tour.title);
  const summaryKnown =
    Boolean(thai) &&
    (normalizeGuestCopy(tour.summary) === normalizeGuestCopy(englishSummary ?? "") ||
      normalizeGuestCopy(tour.summary) === normalizeGuestCopy(thai?.summary ?? ""));

  return {
    title: thai?.title ?? tour.title,
    summary: summaryKnown && thai ? thai.summary : tour.summary,
    durationLabel: tour.durationLabel
      ? (DURATION_TH[tour.durationLabel] ?? tour.durationLabel)
      : null,
    priceLabel: tour.priceLabel ? translatePriceLabel(tour.priceLabel) : null,
    linkLabel: tour.linkLabel ? (LINK_TH[tour.linkLabel] ?? tour.linkLabel) : null,
  };
}

export function guestTourLinkLabel(label: string, locale: Locale) {
  if (locale !== "th") {
    return label;
  }
  return LINK_TH[label] ?? label;
}
