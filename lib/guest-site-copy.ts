import type { Locale } from "@/lib/i18n";

const copy = {
  en: {
    languageChoice: "Language",
    chooseLanguage: "Choose your language",
    chooseLanguageTh: "เลือกภาษา",
    navLabel: "Guest navigation",
    mainNavLabel: "Main navigation",
    navGallery: "Gallery",
    navLocation: "Location",
    navContact: "Contact",
    navRooms: "Rooms",
    navCancellation: "Cancellation",
    footerNavLabel: "Guest pages",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    opensNewTab: "(opens in new tab)",
    backToHome: "Back to home",
    requestStay: "Request a stay",
    checkDates: "Check dates",
    checkIn: "Check in",
    checkOut: "Check out",
    seeRooms: "See available rooms",
    checkingDates: "Checking dates…",
    checkingRooms: "Checking which rooms are free for your stay…",
    changeDates: "Change dates",
    details: "Details",
    bookNow: "Book now",
    fullyBooked: "Fully booked",
    perNight: "per night",
    forTheStay: "for the stay",
    checkYourDates: "Check your dates",
    datesPromptRest: "to see which rooms are free for your stay.",
    availabilityUnconfirmed:
      "Live availability couldn’t be confirmed — rooms marked open may already be full when you reserve.",
    readyToBook: "Ready to book",
    continueBooking: "Continue booking",
    yourDates: "Your selected dates",
    guestBenefits: "Guest benefits",
    selectCheckIn: "Select check-in",
    selectCheckOut: "Select check-out",
    changeCheckInHint:
      "Tap another date to change check-in. Tap the selected date to choose check-out.",
    changeConfirmedCheckInHint: "Tap check-in to change it.",
    chooseMonth: "Choose a month",
    chooseMonthHint: "Pick a month to see which nights are open.",
    thisMonth: "This month",
    monthClosed: "Closed",
    closeCalendar: "Close calendar",
    close: "Close",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    previousYear: "Previous year",
    nextYear: "Next year",
    chooseStayDates: "Choose your stay dates",
    done: "Done",
    calendarFull: "Full",
    checkingNights: "Checking which nights are full…",
    nightsUnavailable: "Could not check which nights are full. You can still choose dates.",
    checkingAvailability: "checking availability",
    nightFull: "That night is fully booked — try another date.",
    fullHint: "Dates marked Full have no rooms left that night.",
    departureFullHint: "Check-out can land on a Full morning.",
    houseRules: "House rules",
    viewGarden: "View the garden →",
    findOnMap: "Find us on the map →",
    locationNear: "Location near {place} →",
    stayAvailabilityFor: "for",
    percentOff: "{percent}% off",
    night: "night",
    nights: "nights",
    total: "total",
    closeRoom: "Close room details",
    otherRooms: "Other rooms",
    previousRoom: "Previous room",
    nextRoom: "Next room",
    prev: "Prev",
    next: "Next",
    roomCount: "{current} of {total}",
    included: "Included with your stay",
    amenitiesLabel: "{room} amenities",
    viewDetails: "View details for {room}",
    roomFullRecovery:
      "This room type is full for the dates shown. Try other dates, or look at rooms that still have availability.",
    checkAvailability: "Check availability for your stay",
    galleryNote: "Gallery",
    galleryTitle: "A look around {property}.",
    galleryBodyRooms:
      "Room photos first, then the guesthouse, garden, and common areas near Tha Pae Gate, Chiang Mai.",
    galleryBodyPlace:
      "The guesthouse, garden, and common areas near Tha Pae Gate, Chiang Mai.",
    contactNote: "Contact",
    contactTitle: "Ask the house",
    contactBody:
      "Send a short message and we’ll reply by email. Prefer chat or a call? Use the channels beside the form.",
    emailMessage: "Email message",
    contactName: "Name",
    contactEmail: "Email",
    contactPhone: "Phone (optional)",
    contactMessage: "Message",
    required: "Required",
    sendMessage: "Send message",
    sending: "Sending…",
    sendAnother: "Send another message",
    contactSuccessNote: "Prefer chat or a call? The channels beside this note stay available.",
    contactUnavailable:
      "Email contact is not set up yet for {property}. Use LINE, WhatsApp, or telephone if they appear beside this form.",
    reachAlso: "Reach us also",
    openChat: "Open chat",
    messageUs: "Message us",
    telephone: "Telephone",
    toursNote: "Tours",
    toursTitle: "Experiences around Chiang Mai.",
    toursBody:
      "Temples, mountains, cooking, and ethical wildlife visits we can help arrange from our guesthouse near Tha Pae Gate. Tell us what you want when you book, or ask at the front desk for current operators and pickup times.",
    termsNote: "Terms",
    termsTitle: "Booking terms",
    termsTimes: "Check-in: {from} to {until}. Quiet hours from {quiet}.",
    privacyNote: "Privacy",
    privacyTitle: "Privacy policy",
    privacyContact: "Contact: {email}",
    privacyContactFallback: "use the email on your booking confirmation",
    cancellationNote: "Cancellation",
    cancellationTitle: "Cancellation policy",
    locationNote: "Location",
    locationFind: "Find {property}",
    locationVisit: "Visit {property} in {place}.",
    locationIntro:
      "{property} is a family-run, Thai traditional style guesthouse on Tha Phae Road Soi 6, 100 metres from Tha Phae Gate at the edge of Chiang Mai Old City. The Sunday Walking Street starts two minutes from the door, and the Night Bazaar is a 12-minute walk.",
    howToFind: "How to find us",
    locationLabel: "Location",
    locationEmpty: "Add your address in staff settings to show a map pin here.",
    mapTitle: "Map showing {address}",
    openMaps: "Open in Google Maps",
    openAddressMaps: "Open this address in Google Maps",
    nearby: "What’s nearby",
    nearbyIntro: "Distances from the guesthouse door. Road routes run a little longer.",
    place: "Place",
    distance: "Distance",
    gettingThere: "Getting there",
    gettingHere: "Getting here",
    fromAirport: "From Chiang Mai Airport",
    fromAirportBody: "About 5 km. A taxi from the airport rank or a Grab takes 15 to 20 minutes.",
    fromRail: "From the railway station",
    fromRailBody: "About 2.5 km. Around 10 minutes by Grab, taxi or red songthaew.",
    fromBus: "From Arcade Bus Terminal",
    fromBusBody: "About 3 km. Around 15 minutes by Grab, taxi or red songthaew.",
    showDriver: "Show your driver this address:",
    orSay: "Or say “Tha Phae Road Soi 6, near Tha Phae Gate” and open the",
    mapsPin: "Google Maps pin",
    areaTitle: "Is Tha Phae a good area to stay?",
    areaBody1:
      "For most first visits, yes. Tha Phae Gate is where the Old City meets the busier streets running east to the river, so you can walk to the temples inside the moat in one direction and to the markets in the other.",
    areaBody2:
      "Tha Phae Road is lined with cafés, restaurants and massage shops. Warorot Market is the place for local food and snacks, the Night Bazaar fills Chang Klan Road every evening, and on Sundays the Walking Street market runs from the gate deep into the Old City.",
    faqTitle: "Common questions",
    linkInvalid: "This link is not valid.",
    helloGuest: "Hello, {name}.",
  },
  th: {
    languageChoice: "ภาษา",
    chooseLanguage: "Choose your language",
    chooseLanguageTh: "เลือกภาษา",
    navLabel: "เมนูสำหรับแขก",
    mainNavLabel: "เมนูหลัก",
    navGallery: "แกลเลอรี",
    navLocation: "ที่ตั้ง",
    navContact: "ติดต่อ",
    navRooms: "ห้องพัก",
    navCancellation: "การยกเลิก",
    footerNavLabel: "หน้าสำหรับแขก",
    openMenu: "เปิดเมนู",
    closeMenu: "ปิดเมนู",
    opensNewTab: "(เปิดแท็บใหม่)",
    backToHome: "กลับหน้าแรก",
    requestStay: "ขอจองที่พัก",
    checkDates: "เลือกวันที่",
    checkIn: "เช็คอิน",
    checkOut: "เช็คเอาท์",
    seeRooms: "ดูห้องว่าง",
    checkingDates: "กำลังตรวจวันที่…",
    checkingRooms: "กำลังตรวจว่าห้องไหนว่างสำหรับการเข้าพัก…",
    changeDates: "เปลี่ยนวันที่",
    details: "รายละเอียด",
    bookNow: "จองเลย",
    fullyBooked: "เต็มแล้ว",
    perNight: "ต่อคืน",
    forTheStay: "สำหรับการเข้าพัก",
    checkYourDates: "ตรวจวันที่",
    datesPromptRest: "เพื่อดูว่าห้องไหนว่างสำหรับการเข้าพัก",
    availabilityUnconfirmed:
      "ยังยืนยันห้องว่างแบบเรียลไทม์ไม่ได้ ห้องที่ขึ้นว่าว่างอาจเต็มแล้วตอนจอง",
    readyToBook: "พร้อมจอง",
    continueBooking: "ดำเนินการจองต่อ",
    yourDates: "วันที่ที่เลือก",
    guestBenefits: "สิ่งที่แขกได้รับ",
    selectCheckIn: "เลือกวันเช็คอิน",
    selectCheckOut: "เลือกวันเช็คเอาท์",
    changeCheckInHint:
      "แตะวันอื่นเพื่อเปลี่ยนวันเช็คอิน แตะวันที่เลือกไว้เพื่อเลือกวันเช็คเอาท์",
    changeConfirmedCheckInHint: "แตะวันเช็คอินเพื่อเปลี่ยน",
    chooseMonth: "เลือกเดือน",
    chooseMonthHint: "เลือกเดือนก่อน แล้วดูว่าคืนไหนว่าง",
    thisMonth: "เดือนนี้",
    monthClosed: "ปิด",
    closeCalendar: "ปิดปฏิทิน",
    close: "ปิด",
    previousMonth: "เดือนก่อน",
    nextMonth: "เดือนถัดไป",
    previousYear: "ปีก่อน",
    nextYear: "ปีถัดไป",
    chooseStayDates: "เลือกวันที่เข้าพัก",
    done: "เสร็จ",
    calendarFull: "เต็ม",
    checkingNights: "กำลังตรวจว่าคืนไหนเต็ม…",
    nightsUnavailable: "ตรวจไม่ได้ว่าคืนไหนเต็ม ยังเลือกวันที่ได้",
    checkingAvailability: "กำลังตรวจห้องว่าง",
    nightFull: "คืนนั้นเต็มแล้ว ลองวันอื่น",
    fullHint: "วันที่ขึ้นว่าเต็ม คือไม่มีห้องว่างในคืนนั้น",
    departureFullHint: "เช็คเอาท์ได้ในเช้าที่ขึ้นว่าเต็ม",
    houseRules: "กฎของบ้าน",
    viewGarden: "ดูสวน →",
    findOnMap: "ดูที่ตั้งบนแผนที่ →",
    locationNear: "ที่ตั้งใกล้{place} →",
    stayAvailabilityFor: "สำหรับ",
    percentOff: "ลด {percent}%",
    night: "คืน",
    nights: "คืน",
    total: "รวม",
    closeRoom: "ปิดรายละเอียดห้อง",
    otherRooms: "ห้องอื่น",
    previousRoom: "ห้องก่อนหน้า",
    nextRoom: "ห้องถัดไป",
    prev: "ก่อนหน้า",
    next: "ถัดไป",
    roomCount: "{current} จาก {total}",
    included: "รวมอยู่ในที่พัก",
    amenitiesLabel: "สิ่งอำนวยความสะดวก {room}",
    viewDetails: "ดูรายละเอียด {room}",
    roomFullRecovery:
      "ห้องประเภทนี้เต็มสำหรับวันที่แสดง ลองเปลี่ยนวัน หรือดูห้องที่ยังว่าง",
    checkAvailability: "ตรวจห้องว่างสำหรับการเข้าพัก",
    galleryNote: "แกลเลอรี",
    galleryTitle: "บรรยากาศรอบ {property}",
    galleryBodyRooms:
      "ภาพห้องพักก่อน แล้วตามด้วยตัวบ้าน สวน และพื้นที่ส่วนกลาง ใกล้ประตูท่าแพ เชียงใหม่",
    galleryBodyPlace: "ตัวบ้าน สวน และพื้นที่ส่วนกลาง ใกล้ประตูท่าแพ เชียงใหม่",
    contactNote: "ติดต่อ",
    contactTitle: "ทักบ้านนี้",
    contactBody:
      "ส่งข้อความสั้นๆ เราจะตอบทางอีเมล หากอยากแชทหรือโทร ใช้ช่องทางข้างแบบฟอร์ม",
    emailMessage: "ข้อความอีเมล",
    contactName: "ชื่อ",
    contactEmail: "อีเมล",
    contactPhone: "โทรศัพท์ (ไม่บังคับ)",
    contactMessage: "ข้อความ",
    required: "จำเป็น",
    sendMessage: "ส่งข้อความ",
    sending: "กำลังส่ง…",
    sendAnother: "ส่งข้อความอีกครั้ง",
    contactSuccessNote: "อยากแชทหรือโทร ช่องทางข้างข้อความนี้ยังใช้ได้",
    contactUnavailable:
      "อีเมลของ {property} ยังไม่พร้อม ใช้ LINE, WhatsApp หรือโทรศัพท์ หากแสดงอยู่ข้างแบบฟอร์ม",
    reachAlso: "ติดต่อทางอื่น",
    openChat: "เปิดแชท",
    messageUs: "ส่งข้อความหาเรา",
    telephone: "โทรศัพท์",
    toursNote: "ทัวร์",
    toursTitle: "ทริปรอบเชียงใหม่",
    toursBody:
      "วัด ภูเขา เรียนทำอาหาร และชมสัตว์แบบไม่ขี่ เราช่วยจัดจากเกสต์เฮาส์ใกล้ประตูท่าแพ บอกสิ่งที่อยากไปตอนจอง หรือถามที่เคาน์เตอร์เรื่องผู้จัดและเวลารับ",
    termsNote: "ข้อกำหนด",
    termsTitle: "ข้อกำหนดการจอง",
    termsTimes: "เช็คอิน: {from} ถึง {until} งดเสียงดังตั้งแต่ {quiet}",
    privacyNote: "ความเป็นส่วนตัว",
    privacyTitle: "นโยบายความเป็นส่วนตัว",
    privacyContact: "ติดต่อ: {email}",
    privacyContactFallback: "ใช้อีเมลในหน้ายืนยันการจอง",
    cancellationNote: "การยกเลิก",
    cancellationTitle: "นโยบายการยกเลิก",
    locationNote: "ที่ตั้ง",
    locationFind: "มาที่ {property}",
    locationVisit: "มาเยี่ยม {property} ที่ {place}",
    locationIntro:
      "{property} เป็นเกสต์เฮาส์สไตล์ไทยดั้งเดิมที่ดูแลโดยครอบครัว อยู่ถนนท่าแพ ซอย 6 ห่างจากประตูท่าแพประมาณ 100 เมตร ริมเมืองเก่าเชียงใหม่ ถนนคนเดินวันอาทิตย์เริ่มห่างจากประตูประมาณ 2 นาที และไนท์บาซาร์เดินประมาณ 12 นาที",
    howToFind: "มาที่นี่อย่างไร",
    locationLabel: "ที่ตั้ง",
    locationEmpty: "เพิ่มที่อยู่ในหน้าตั้งค่าพนักงาน เพื่อแสดงหมุดแผนที่ตรงนี้",
    mapTitle: "แผนที่แสดง {address}",
    openMaps: "เปิดใน Google Maps",
    openAddressMaps: "เปิดที่อยู่นี้ใน Google Maps",
    nearby: "อะไรอยู่ใกล้",
    nearbyIntro: "ระยะทางจากประตูที่พัก เส้นทางถนนอาจไกลกว่านี้เล็กน้อย",
    place: "สถานที่",
    distance: "ระยะทาง",
    gettingThere: "การเดินทาง",
    gettingHere: "เดินทางมา",
    fromAirport: "จากสนามบินเชียงใหม่",
    fromAirportBody: "ประมาณ 5 กม. แท็กซี่จากสนามบินหรือ Grab ใช้เวลา 15–20 นาที",
    fromRail: "จากสถานีรถไฟ",
    fromRailBody: "ประมาณ 2.5 กม. Grab แท็กซี่ หรือสองแถวแดง ประมาณ 10 นาที",
    fromBus: "จากสถานีขนส่งอาเขต",
    fromBusBody: "ประมาณ 3 กม. Grab แท็กซี่ หรือสองแถวแดง ประมาณ 15 นาที",
    showDriver: "แสดงที่อยู่นี้ให้คนขับ:",
    orSay: "หรือบอกว่า “ถนนท่าแพ ซอย 6 ใกล้ประตูท่าแพ” แล้วเปิด",
    mapsPin: "หมุด Google Maps",
    areaTitle: "ท่าแพเป็นย่านที่ดีสำหรับการพักไหม",
    areaBody1:
      "สำหรับการมาครั้งแรก ส่วนใหญ่ใช่ ประตูท่าแพคือจุดที่เมืองเก่าบรรจบถนนที่คึกคักทางตะวันออกไปสู่แม่น้ำ เดินไปวัดในคูเมืองทางหนึ่ง และไปตลาดอีกทางหนึ่ง",
    areaBody2:
      "ถนนท่าแพเรียงรายด้วยคาเฟ่ ร้านอาหาร และร้านนวด ตลาดวโรรสคือที่ของอาหารและของกินเล่น ไนท์บาซาร์เต็มถนนช้างคลานทุกเย็น และวันอาทิตย์ถนนคนเดินเริ่มจากประตูเข้าไปในเมืองเก่า",
    faqTitle: "คำถามที่พบบ่อย",
    linkInvalid: "ลิงก์นี้ใช้ไม่ได้",
    helloGuest: "สวัสดี {name}",
  },
} as const;

export type GuestCopyKey = keyof (typeof copy)["en"];

export function guestCopy(locale: Locale, key: GuestCopyKey): string {
  return copy[locale][key];
}

export function guestCopyReplace(
  locale: Locale,
  key: GuestCopyKey,
  values: Record<string, string>,
): string {
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, value),
    guestCopy(locale, key),
  );
}

export function guestWeekdays(locale: Locale): readonly string[] {
  return locale === "th"
    ? ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"]
    : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
}

export function guestDateError(locale: Locale, minNights: number, maxNights: number): string {
  if (locale === "th") {
    return `วันเช็คเอาท์ต้องอยู่หลังวันเช็คอิน เลือกเข้าพัก ${minNights}–${maxNights} คืน โดยเริ่มจากวันนี้`;
  }

  return `Check-out must be after check-in. Choose a stay between ${minNights} and ${maxNights} nights, starting from today.`;
}

export function guestMoreRoomTypes(count: number, locale: Locale): string {
  if (locale === "th") {
    return count === 1 ? "อีก 1 ประเภทห้อง" : `อีก ${count} ประเภทห้อง`;
  }

  return count === 1 ? "1 more room type" : `${count} more room types`;
}

export function guestStayPrice(amount: string, locale: Locale): string {
  return locale === "th" ? `${amount} สำหรับการเข้าพัก` : `${amount} for the stay`;
}

const assurances = {
  en: [
    { accent: "Best rate", rest: "guarantee", detail: "when you book direct" },
    { accent: "Flexible", rest: "cancellation", detail: "full payment refund 3+ days out" },
    { accent: "Free", rest: "luggage storage", detail: "before and after your stay" },
    { accent: "Scooter", rest: "rental", detail: "available on site" },
    { accent: "Discounted", rest: "tours", detail: "local picks at guest rates" },
  ],
  th: [
    { accent: "ราคาดีที่สุด", rest: "การันตี", detail: "เมื่อจองตรงกับที่พัก" },
    { accent: "ยกเลิก", rest: "ยืดหยุ่น", detail: "คืนเงินเต็มจำนวน หากยกเลิกก่อนอย่างน้อย 3 วัน" },
    { accent: "ฝากกระเป๋า", rest: "ฟรี", detail: "ก่อนและหลังเข้าพัก" },
    { accent: "เช่า", rest: "สกู๊ตเตอร์", detail: "มีบริการที่ที่พัก" },
    { accent: "ทัวร์", rest: "ราคาพิเศษ", detail: "ทริปท้องถิ่นในเรทแขก" },
  ],
} as const;

export function guestAssurances(locale: Locale) {
  return assurances[locale];
}

const nearby = {
  en: [
    ["Tha Phae Gate", "100 m", "2 minutes on foot"],
    ["Sunday Walking Street (starts at Tha Phae Gate)", "100 m", "2 minutes on foot"],
    ["Warorot Market", "700 m", "10 minutes on foot"],
    ["Wat Chedi Luang", "1 km", "12 minutes on foot"],
    ["Night Bazaar", "1 km", "12 minutes on foot"],
    ["Nawarat Bridge and the Ping River", "1 km", "12 minutes on foot"],
    ["Wat Phra Singh", "1.5 km", "20 minutes on foot or 5 by tuk-tuk"],
    ["Chiang Mai Railway Station", "2.5 km", "10 minutes by car"],
    ["Arcade Bus Terminal", "3 km", "15 minutes by car"],
    ["Nimman Road", "3.5 km", "15 minutes by car"],
    ["Chiang Mai International Airport", "5 km", "15 to 20 minutes by car"],
  ],
  th: [
    ["ประตูท่าแพ", "100 ม.", "เดิน 2 นาที"],
    ["ถนนคนเดินวันอาทิตย์ (เริ่มที่ประตูท่าแพ)", "100 ม.", "เดิน 2 นาที"],
    ["ตลาดวโรรส", "700 ม.", "เดิน 10 นาที"],
    ["วัดเจดีย์หลวง", "1 กม.", "เดิน 12 นาที"],
    ["ไนท์บาซาร์", "1 กม.", "เดิน 12 นาที"],
    ["สะพานนวรัฐและแม่น้ำปิง", "1 กม.", "เดิน 12 นาที"],
    ["วัดพระสิงห์", "1.5 กม.", "เดิน 20 นาที หรือตุ๊กตุ๊ก 5 นาที"],
    ["สถานีรถไฟเชียงใหม่", "2.5 กม.", "รถ 10 นาที"],
    ["สถานีขนส่งอาเขต", "3 กม.", "รถ 15 นาที"],
    ["ถนนนิมมาน", "3.5 กม.", "รถ 15 นาที"],
    ["สนามบินเชียงใหม่", "5 กม.", "รถ 15–20 นาที"],
  ],
} as const;

export function guestNearbyPlaces(locale: Locale) {
  return nearby[locale].map(([name, distance, travel]) => ({ name, distance, travel }));
}

export function localizeHouseRule(rule: string, locale: Locale): string {
  if (locale !== "th") {
    return rule;
  }

  const trimmed = rule.trim();
  const checkIn = trimmed.match(
    /^Check-in is from (.+) to (.+)\. Email us if you need a later arrival\.?$/i,
  );
  if (checkIn) {
    return `เช็คอินได้ตั้งแต่ ${checkIn[1]} ถึง ${checkIn[2]} หากมาถึงช้ากว่านี้ ส่งอีเมลแจ้งเรา`;
  }

  const quiet = trimmed.match(/^Quiet hours start at (.+) so guests and families can rest\.?$/i);
  if (quiet) {
    return `งดเสียงดังตั้งแต่ ${quiet[1]} เพื่อให้แขกและครอบครัวได้พักผ่อน`;
  }

  if (/^Breakfast is included/i.test(trimmed)) {
    return "อาหารเช้ารวมอยู่ในทุกการจองที่ยืนยันแล้ว";
  }

  return rule;
}
