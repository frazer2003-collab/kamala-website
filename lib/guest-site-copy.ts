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
    toursComingSoon: "Tours coming soon",
    toursComingSoonBody:
      "Check back shortly — we are putting together local experiences for guests.",
    toursAvailable: "Available tours",
    toursBookAhead:
      "Prefer to book ahead? Tell us which experience you want when you request a stay, or ask at {property} when you arrive.",
    arrangeFrontDesk: "Arrange at the front desk",
    galleryRoomsTitle: "Rooms",
    galleryRoomsBody: "A look inside each room type.",
    galleryPlaceTitle: "Around the guesthouse",
    galleryPlaceBody: "Common areas, garden, and the neighborhood feel.",
    galleryPlaceFallback: "Photos of the guesthouse, garden, and common areas.",
    promoNightsLine:
      "Promotional pricing applies to {promoNights} of {nights} night{plural}.",
    standardRateLine: "Standard rate is {price}/night.",
    stayChangeTitle: "Change your stay",
    stayChangeNow: "Now: {stay}",
    stayChangePickRoom: "1. Pick a room",
    stayChangeYourRoom: "Your room now",
    stayChangePickDates: "2. Pick your dates",
    stayChangeGreyDates: "Grey dates are taken for this room.",
    stayChangeGreyDatesFor: "Grey dates are taken for {room}.",
    stayChangeNeedChoice: "Pick a new room or new dates to see the price.",
    stayChangeChecking: "Checking {room}…",
    stayChangeNew: "New: {stay}",
    stayChangePayMore:
      "This stay costs {amount} more. Pay by bank transfer or card.",
    stayChangeUpdating: "Updating your stay…",
    stayChangeConfirming: "Confirming your payment. This takes a few seconds.",
    stayChangeUpdated: "Your stay is updated.",
    stayChangeUpdatedBody: "We’ve let the guesthouse know. See you soon, {name}.",
    stayChangeBankPending: "Thanks — we’re checking your transfer.",
    stayChangeBankPendingBody:
      "Your stay moves to these dates once we see the payment. We’ll email you.",
    stayChangeNeedElse: "Need something else?",
    stayChangePaid: "{amount} paid",
    stayChangePickDatesAgain: "Pick your dates again.",
    stayChangeCardStartFailed: "We couldn’t start the card payment. Please try again.",
    stayChangeGenericError:
      "Something went wrong. Your stay is unchanged — please try again.",
    stayChangeQuoteFailed: "We couldn’t check those dates. Please try again.",
    stayChangeAvailabilityFailed: "We couldn’t check availability just now. Please try again.",
    stayChangeDatesTaken: "Those dates are taken for this room. Pick other dates.",
    stayChangePayFailed: "The payment didn’t go through. Please try again.",
    stayChangePaying: "Paying…",
    stayChangePayAmount: "Pay {amount}",
    stayChangeNoOnlinePay:
      "Online payment isn’t available right now. Message us and we’ll arrange the extra.",
    stayChangeExtra: "Extra for the new stay",
    stayChangeSentAmount: "I've sent {amount}",
    stayChangeOneMoment: "One moment…",
    stayChangeCannotChange:
      "This stay can’t be changed online. Message us instead.",
    stayChangeNeedDates: "Choose a check-in and check-out date.",
    stayChangeMonthsClosed: "Those months are not open for booking. Choose other dates.",
    stayChangeRoomGone: "That room is no longer available. Pick another.",
    stayChangeSameStay: "This is your current stay. Pick a new room or dates.",
    stayChangePriceChanged:
      "The price for these dates just changed. Check the new amount and try again.",
    stayChangeStale:
      "Your stay changed while you were choosing. Reload the page and try again.",
    stayChangeRefundFailed:
      "We couldn’t refund your card automatically. Message us and we’ll sort it out.",
    stayChangeRefundRetry:
      "We couldn’t refund your card just now, so your stay is unchanged. Please try again or message us.",
    stayChangeMethodUnavailable:
      "That payment method isn’t available right now. Message us to change your stay.",
    stayChangeCardUnavailable:
      "Card payments aren’t available right now. Message us to change your stay.",
    stayChangeConfirmFailed: "We couldn’t confirm the payment. Message us and we’ll check.",
    stayChangePaymentProcessing:
      "Your payment is still processing. We’ll update your stay as soon as it clears.",
    stayChangePaidUnavailable:
      "Someone booked those nights while you were paying, so your stay is unchanged and we refunded the payment to your card.",
    stayChangePaymentFailed: "The payment didn’t go through. Your stay is unchanged.",
    stayChangeNoExtra: "No extra to pay.",
    stayChangeUpdate: "Update stay",
    stayChangeNewTotal: "Your new total is {amount}.",
    stayChangePayMoreCard: "Pay {amount} more, plus a {fee} card fee.",
    stayChangeTransferMore:
      "Transfer {amount} more. Your dates change once we see it.",
    stayChangeCardRefund:
      "We refund {amount} to your card. It usually shows on the card in 5 to 10 business days. The bank decides the exact day.",
    stayChangeBankRefund:
      "We will refund {amount} by bank transfer. Once it is sent, it usually arrives the same day, or the next business day if it goes out after bank hours.",
    stayChangeInvalidBody:
      "Open the Change your stay link from your confirmation email, or contact the guesthouse for help.",
    stayChangeCannotHeading: "This stay can’t be changed online.",
    stayChangeCannotBody: "Message us and we’ll help.",
    stayChangeUnconfirmedHeading: "Your booking isn’t confirmed yet.",
    stayChangeUnconfirmedBody:
      "You can change your stay once we confirm it. Message us if you need something sooner.",
    stayChangeStartedHeading: "Your stay has started.",
    stayChangeStartedBody:
      "Changes on or after check-in day go through the front desk. Message us and we’ll help.",
    stayChangeCheckingHeading: "We’re checking your transfer.",
    stayChangeCheckingBody:
      "Once we see it, your stay moves to {room}, {dates}. We’ll email you.",
    backToProperty: "Back to {property}",
    messagesInvalidBody:
      "Open the private conversation link from your booking email, or contact the guesthouse for help.",
    messagesIntro: "Private messages about your stay. We email you when there is a reply.",
    messagesModify: "Modify your booking",
    messagesCancel: "Cancel booking",
    messagesCancelling: "Cancelling…",
    messagesCancelled: "Your booking is cancelled. A refund is on the way if you paid.",
    messagesCancelConfirm:
      "Cancel this booking? More than 3 days before check-in you get a full refund of your stay payment (card/bank processing fees are kept).",
    chatLoading: "Loading messages…",
    chatUpdated: "Updated {time}",
    chatUpdatesEvery: "Updates every few seconds",
    chatConversation: "Conversation",
    chatRetry: "Retry",
    chatHistory: "Message history",
    chatEmptyGuest:
      "No messages yet. Write Kamala a note — your message stays with this reservation.",
    chatClosed: "This conversation is closed. The full history stays on your booking record.",
    chatUnavailable: "Messaging is unavailable for this booking. History above stays readable.",
    chatYourMessage: "Your message",
    chatPlaceholderGuest: "Ask a question or share arrival details.",
    chatSendHint: "Press Ctrl+Enter or ⌘Enter to send.",
    chatJustNow: "Just now",
    chatCouldNotRefresh: "Could not refresh messages.",
    chatCouldNotLoad: "Could not load messages.",
    chatYou: "You",
    chatNewFrom: "New message from {who}",
    chatSavedGuest: "Saved · Kamala will see your message",
    chatClosedCleared: "Conversation closed. Message history cleared.",
    contactSuccess: "Message sent. We’ll reply by email as soon as we can.",
    contactRateLimit:
      "Too many messages from this connection. Please wait a few minutes and try again, or use LINE / WhatsApp / telephone.",
    contactHuman: "Please confirm you are human, then try again.",
    contactFixFields: "Check the highlighted fields and try again.",
    contactEmailUnset:
      "Email contact is not set up yet. Please use LINE, WhatsApp, or telephone if they are listed beside the form.",
    contactEmailDown:
      "Email contact is temporarily unavailable. Please try LINE, WhatsApp, or telephone, or try again later.",
    contactSendFailed:
      "We could not send your message. Please try again, or use LINE, WhatsApp, or telephone.",
    contactNameRequired: "Enter your name.",
    contactNameLong: "Keep your name under {max} characters.",
    contactEmailRequired: "Enter an email we can reply to.",
    contactEmailInvalid: "Enter a valid email address.",
    contactPhoneInvalid: "Phone needs 7+ digits, or leave blank.",
    contactMessageRequired: "Write a short message.",
    contactMessageLong: "Keep your message under {max} characters.",
    bookingNameRequired: "Please enter the guest name.",
    bookingEmailRequired: "Enter an email address staff can reply to.",
    bookingEmailInvalid: "Enter a valid email address.",
    bookingPhoneRequired: "Enter a phone number we can reach you on.",
    bookingPhoneInvalid: "Enter a valid phone number with at least 7 digits.",
    bookingRoomRequired: "Choose one of the listed rooms.",
    bookingArrivalRequired: "Choose an arrival date.",
    bookingDepartureRequired: "Choose a departure date.",
    bookingDepartureAfter: "Departure must be after arrival.",
    bookingDatePassed: "Choose a date that has not passed.",
    bookingMonthsClosed: "Those months are not open for booking. Choose other dates.",
    bookingRoomFullNote:
      "This room is full. Choose another room or ask about flexible dates in your note.",
    bookingFixFields: "Please fix the highlighted details before sending the request.",
    bookingPayUnavailable:
      "Online payment is temporarily unavailable. Please contact the guesthouse to complete your booking.",
    bookingAvailabilityRetry:
      "We couldn’t confirm availability just now. Please try again in a moment, or message us if it keeps happening.",
    bookingAvailabilityDates: "We couldn’t confirm availability for these dates. Please try again.",
    bookingRoomFullDates: "This room is full for those dates. Choose another room or different dates.",
    bookingPromoInvalidStay: "This promo code can't be used for this stay. Try again or continue without it.",
    bookingPromoInvalid: "This promo code can't be used for this stay.",
    bookingUnavailable:
      "Online booking is temporarily unavailable. Please contact the guesthouse to complete your booking, or try again later.",
    bookingSaveFailed:
      "We couldn’t save this booking just now. Please try again in a moment, or message us if it keeps happening.",
    bookingSaveRequestFailed:
      "We could not save the request. Check the booking details or try again in a moment.",
    bookingCheckoutFailed: "We couldn’t start checkout just now. Please try again in a moment.",
    bookingCardStartFailed: "We could not start card payment. Please try again in a moment.",
    bookingPayMethodFailed: "Payment method update failed. Try again.",
    bookingPayUnconfigured: "Payments are not configured yet.",
    bookingPayExpired: "This payment session expired. Edit details and try again.",
    bookingPaySwitchFailed: "Could not switch payment method. Try again in a moment.",
    cancelTooClose:
      "Online cancel is only available more than 3 days before check-in. Message us and we’ll help.",
    cancelChangePending: "A stay change is still pending. Message us if you need to cancel instead.",
    cancelUnavailable: "This booking can’t be cancelled online. Message us and we’ll help.",
    cancelRefundFailed:
      "We couldn’t refund your card automatically. Message us and we’ll sort the cancel and refund.",
    cancelFailed: "We couldn’t cancel just now. Message us and we’ll help.",
    chatEnterMessage: "Enter a message before sending.",
    chatLinkInvalid: "This conversation link is not valid.",
    chatClosedError: "This conversation is closed.",
    chatSendFailed: "Could not send your message. Try again.",
    errorNote: "Something needs attention",
    errorTitle: "We could not load the booking page.",
    errorBody:
      "Try again in a moment. If this keeps happening, call the guesthouse and staff can check availability for you.",
    errorRetry: "Try loading again",
    follow: "Follow",
    followOn: "Follow on {network}",
    reachUsAria: "Reach us",
    nightOne: "night",
    nightMany: "nights",
    photoAltCount: "{alt} (photo {current} of {total})",
    photoStatus: "Photo {current} of {total}",
    roomPhotosAria: "Room photos",
    prevPhoto: "Previous photo",
    nextPhoto: "Next photo",
    choosePhoto: "Choose photo",
    photoThumbs: "Photo thumbnails",
    showPhoto: "Show photo {current} of {total}",
    galleryEmpty: "Gallery photos are being prepared. Check back soon for images of the guesthouse.",
    closeGallery: "Close gallery",
    galleryPhotoAlt: "{section} photo {current} of {property}",
    galleryLightboxAlt: "Photo {current} of {property}",
    previous: "Previous",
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
    toursComingSoon: "ทัวร์จะมาเร็วๆ นี้",
    toursComingSoonBody: "กลับมาดูอีกครั้ง เรากำลังจัดประสบการณ์ท้องถิ่นสำหรับแขก",
    toursAvailable: "ทัวร์ที่จัดได้",
    toursBookAhead:
      "อยากจองล่วงหน้า บอกเราว่าอยากไปทริปไหนตอนขอเข้าพัก หรือถามที่ {property} เมื่อมาถึง",
    arrangeFrontDesk: "จัดที่เคาน์เตอร์",
    galleryRoomsTitle: "ห้องพัก",
    galleryRoomsBody: "ภาพภายในของแต่ละประเภทห้อง",
    galleryPlaceTitle: "รอบเกสต์เฮาส์",
    galleryPlaceBody: "พื้นที่ส่วนกลาง สวน และบรรยากาศย่านนี้",
    galleryPlaceFallback: "ภาพเกสต์เฮาส์ สวน และพื้นที่ส่วนกลาง",
    promoNightsLine: "ราคาโปรโมชันใช้กับ {promoNights} จาก {nights} คืน",
    standardRateLine: "ราคาปกติ {price} ต่อคืน",
    stayChangeTitle: "เปลี่ยนการเข้าพัก",
    stayChangeNow: "ตอนนี้: {stay}",
    stayChangePickRoom: "1. เลือกห้อง",
    stayChangeYourRoom: "ห้องปัจจุบัน",
    stayChangePickDates: "2. เลือกวันที่",
    stayChangeGreyDates: "วันที่สีเทาไม่ว่างสำหรับห้องนี้",
    stayChangeGreyDatesFor: "วันที่สีเทาไม่ว่างสำหรับ {room}",
    stayChangeNeedChoice: "เลือกห้องใหม่หรือวันใหม่เพื่อดูราคา",
    stayChangeChecking: "กำลังตรวจ {room}…",
    stayChangeNew: "ใหม่: {stay}",
    stayChangePayMore: "การเข้าพักนี้แพงขึ้น {amount} ชำระด้วยการโอนหรือบัตร",
    stayChangeUpdating: "กำลังอัปเดตการเข้าพัก…",
    stayChangeConfirming: "กำลังยืนยันการชำระเงิน ใช้เวลาไม่กี่วินาที",
    stayChangeUpdated: "อัปเดตการเข้าพักแล้ว",
    stayChangeUpdatedBody: "เราแจ้งที่พักแล้ว แล้วพบกัน {name}",
    stayChangeBankPending: "ขอบคุณ เรากำลังตรวจการโอนของคุณ",
    stayChangeBankPendingBody:
      "การเข้าพักจะย้ายไปวันที่เหล่านี้เมื่อเราเห็นยอดเงิน เราจะส่งอีเมลหาคุณ",
    stayChangeNeedElse: "ต้องการอย่างอื่นไหม",
    stayChangePaid: "ชำระแล้ว {amount}",
    stayChangePickDatesAgain: "เลือกวันที่อีกครั้ง",
    stayChangeCardStartFailed: "เริ่มชำระด้วยบัตรไม่ได้ กรุณาลองอีกครั้ง",
    stayChangeGenericError: "มีบางอย่างผิดพลาด การเข้าพักยังไม่เปลี่ยน กรุณาลองอีกครั้ง",
    stayChangeQuoteFailed: "ตรวจวันที่เหล่านั้นไม่ได้ กรุณาลองอีกครั้ง",
    stayChangeAvailabilityFailed: "ตรวจห้องว่างตอนนี้ไม่ได้ กรุณาลองอีกครั้ง",
    stayChangeDatesTaken: "วันที่เหล่านั้นไม่ว่างสำหรับห้องนี้ เลือกวันอื่น",
    stayChangePayFailed: "ชำระเงินไม่สำเร็จ กรุณาลองอีกครั้ง",
    stayChangePaying: "กำลังชำระ…",
    stayChangePayAmount: "ชำระ {amount}",
    stayChangeNoOnlinePay:
      "ชำระออนไลน์ยังไม่พร้อมตอนนี้ ส่งข้อความหาเรา แล้วเราจะจัดยอดส่วนต่างให้",
    stayChangeExtra: "ส่วนต่างของการเข้าพักใหม่",
    stayChangeSentAmount: "โอนแล้ว {amount}",
    stayChangeOneMoment: "รอสักครู่…",
    stayChangeCannotChange: "เปลี่ยนการเข้าพักนี้ทางออนไลน์ไม่ได้ ส่งข้อความหาเราแทน",
    stayChangeNeedDates: "เลือกวันเช็คอินและเช็คเอาท์",
    stayChangeMonthsClosed: "เดือนเหล่านั้นยังไม่เปิดรับจอง เลือกวันอื่น",
    stayChangeRoomGone: "ห้องนั้นไม่ว่างแล้ว เลือกห้องอื่น",
    stayChangeSameStay: "นี่คือการเข้าพักปัจจุบัน เลือกห้องหรือวันใหม่",
    stayChangePriceChanged: "ราคาของวันที่เหล่านี้เพิ่งเปลี่ยน ตรวจยอดใหม่แล้วลองอีกครั้ง",
    stayChangeStale: "การเข้าพักเปลี่ยนระหว่างที่คุณเลือก โหลดหน้าใหม่แล้วลองอีกครั้ง",
    stayChangeRefundFailed: "คืนเงินบัตรอัตโนมัติไม่ได้ ส่งข้อความหาเรา แล้วเราจะจัดการให้",
    stayChangeRefundRetry:
      "คืนเงินบัตรตอนนี้ไม่ได้ การเข้าพักจึงยังไม่เปลี่ยน กรุณาลองอีกครั้งหรือส่งข้อความหาเรา",
    stayChangeMethodUnavailable:
      "วิธีชำระนั้นยังไม่พร้อมตอนนี้ ส่งข้อความหาเราเพื่อเปลี่ยนการเข้าพัก",
    stayChangeCardUnavailable:
      "ชำระด้วยบัตรยังไม่พร้อมตอนนี้ ส่งข้อความหาเราเพื่อเปลี่ยนการเข้าพัก",
    stayChangeConfirmFailed: "ยืนยันการชำระเงินไม่ได้ ส่งข้อความหาเรา แล้วเราจะตรวจให้",
    stayChangePaymentProcessing:
      "การชำระเงินยังดำเนินการอยู่ เราจะอัปเดตการเข้าพักทันทีที่ยอดผ่าน",
    stayChangePaidUnavailable:
      "มีคนจองคืนเหล่านั้นระหว่างที่คุณชำระ การเข้าพักจึงยังไม่เปลี่ยน และเราคืนเงินเข้าบัตรแล้ว",
    stayChangePaymentFailed: "ชำระเงินไม่สำเร็จ การเข้าพักยังไม่เปลี่ยน",
    stayChangeNoExtra: "ไม่มียอดเพิ่ม",
    stayChangeUpdate: "อัปเดตการเข้าพัก",
    stayChangeNewTotal: "ยอดใหม่คือ {amount}",
    stayChangePayMoreCard: "ชำระเพิ่ม {amount} และค่าธรรมเนียมบัตร {fee}",
    stayChangeTransferMore: "โอนเพิ่ม {amount} วันที่เปลี่ยนเมื่อเราเห็นยอด",
    stayChangeCardRefund:
      "เราคืน {amount} เข้าบัตรของคุณ โดยทั่วไปขึ้นใน 5 ถึง 10 วันทำการ ธนาคารเป็นผู้กำหนดวัน",
    stayChangeBankRefund:
      "เราจะคืน {amount} โดยโอนเข้าบัญชี โดยทั่วไปถึงในวันเดียวกัน หรือวันทำการถัดไปหากส่งหลังเวลาธนาคาร",
    stayChangeInvalidBody:
      "เปิดลิงก์เปลี่ยนการเข้าพักจากอีเมลยืนยัน หรือติดต่อที่พักเพื่อขอความช่วยเหลือ",
    stayChangeCannotHeading: "เปลี่ยนการเข้าพักนี้ทางออนไลน์ไม่ได้",
    stayChangeCannotBody: "ส่งข้อความหาเรา แล้วเราจะช่วย",
    stayChangeUnconfirmedHeading: "การจองยังไม่ได้รับการยืนยัน",
    stayChangeUnconfirmedBody:
      "เปลี่ยนการเข้าพักได้เมื่อเรายืนยันแล้ว ส่งข้อความหาเราหากต้องการความช่วยเหลือก่อนหน้านั้น",
    stayChangeStartedHeading: "การเข้าพักเริ่มแล้ว",
    stayChangeStartedBody:
      "การเปลี่ยนในวันเช็คอินหรือหลังจากนั้นทำผ่านเคาน์เตอร์ ส่งข้อความหาเรา แล้วเราจะช่วย",
    stayChangeCheckingHeading: "เรากำลังตรวจการโอนของคุณ",
    stayChangeCheckingBody: "เมื่อเห็นยอดแล้ว การเข้าพักจะย้ายไป {room} {dates} เราจะส่งอีเมลหาคุณ",
    backToProperty: "กลับไปที่ {property}",
    messagesInvalidBody:
      "เปิดลิงก์สนทนาส่วนตัวจากอีเมลการจอง หรือติดต่อที่พักเพื่อขอความช่วยเหลือ",
    messagesIntro: "ข้อความส่วนตัวเกี่ยวกับการเข้าพัก เราจะส่งอีเมลเมื่อมีการตอบกลับ",
    messagesModify: "แก้ไขการจอง",
    messagesCancel: "ยกเลิกการจอง",
    messagesCancelling: "กำลังยกเลิก…",
    messagesCancelled: "ยกเลิกการจองแล้ว หากชำระเงินไว้ จะมีการคืนเงิน",
    messagesCancelConfirm:
      "ยกเลิกการจองนี้หรือไม่ หากยกเลิกก่อนเช็คอินมากกว่า 3 วัน จะได้คืนค่าที่พักเต็มจำนวน (หักค่าธรรมเนียมบัตรหรือธนาคาร)",
    chatLoading: "กำลังโหลดข้อความ…",
    chatUpdated: "อัปเดตเมื่อ {time}",
    chatUpdatesEvery: "อัปเดตทุกไม่กี่วินาที",
    chatConversation: "การสนทนา",
    chatRetry: "ลองอีกครั้ง",
    chatHistory: "ประวัติข้อความ",
    chatEmptyGuest: "ยังไม่มีข้อความ เขียนถึงกมลาได้ ข้อความจะอยู่กับการจองนี้",
    chatClosed: "การสนทนานี้ปิดแล้ว ประวัติทั้งหมดยังอยู่ในการจองของคุณ",
    chatUnavailable: "ส่งข้อความสำหรับการจองนี้ไม่ได้ ประวติด้านบนยังอ่านได้",
    chatYourMessage: "ข้อความของคุณ",
    chatPlaceholderGuest: "ถามคำถามหรือแจ้งรายละเอียดการมาถึง",
    chatSendHint: "กด Ctrl+Enter หรือ ⌘Enter เพื่อส่ง",
    chatJustNow: "เมื่อกี้",
    chatCouldNotRefresh: "รีเฟรชข้อความไม่ได้",
    chatCouldNotLoad: "โหลดข้อความไม่ได้",
    chatYou: "คุณ",
    chatNewFrom: "ข้อความใหม่จาก {who}",
    chatSavedGuest: "บันทึกแล้ว · กมลาจะเห็นข้อความของคุณ",
    chatClosedCleared: "ปิดการสนทนาแล้ว ประวัติข้อความถูกล้าง",
    contactSuccess: "ส่งข้อความแล้ว เราจะตอบทางอีเมลโดยเร็ว",
    contactRateLimit:
      "ส่งข้อความจากเครือข่ายนี้บ่อยเกินไป รอสักครู่แล้วลองใหม่ หรือใช้ LINE / WhatsApp / โทรศัพท์",
    contactHuman: "ยืนยันว่าคุณเป็นมนุษย์ แล้วลองอีกครั้ง",
    contactFixFields: "ตรวจช่องที่ไฮไลต์แล้วลองอีกครั้ง",
    contactEmailUnset:
      "อีเมลติดต่อยังไม่พร้อม ใช้ LINE, WhatsApp หรือโทรศัพท์ หากแสดงอยู่ข้างแบบฟอร์ม",
    contactEmailDown:
      "อีเมลติดต่อใช้ไม่ได้ชั่วคราว ลอง LINE, WhatsApp หรือโทรศัพท์ หรือลองใหม่ภายหลัง",
    contactSendFailed: "ส่งข้อความไม่ได้ ลองอีกครั้ง หรือใช้ LINE, WhatsApp หรือโทรศัพท์",
    contactNameRequired: "ใส่ชื่อของคุณ",
    contactNameLong: "ชื่อต้องสั้นกว่า {max} ตัวอักษร",
    contactEmailRequired: "ใส่อีเมลที่เราตอบกลับได้",
    contactEmailInvalid: "ใส่อีเมลที่ถูกต้อง",
    contactPhoneInvalid: "โทรศัพท์ต้องมีอย่างน้อย 7 หลัก หรือเว้นว่าง",
    contactMessageRequired: "เขียนข้อความสั้นๆ",
    contactMessageLong: "ข้อความต้องสั้นกว่า {max} ตัวอักษร",
    bookingNameRequired: "กรุณาใส่ชื่อแขก",
    bookingEmailRequired: "ใส่อีเมลที่เจ้าหน้าที่ตอบกลับได้",
    bookingEmailInvalid: "ใส่อีเมลที่ถูกต้อง",
    bookingPhoneRequired: "ใส่เบอร์โทรที่ติดต่อได้",
    bookingPhoneInvalid: "ใส่เบอร์โทรที่ถูกต้อง อย่างน้อย 7 หลัก",
    bookingRoomRequired: "เลือกห้องจากรายการ",
    bookingArrivalRequired: "เลือกวันเช็คอิน",
    bookingDepartureRequired: "เลือกวันเช็คเอาท์",
    bookingDepartureAfter: "วันเช็คเอาท์ต้องอยู่หลังวันเช็คอิน",
    bookingDatePassed: "เลือกวันที่ที่ยังไม่ผ่านไป",
    bookingMonthsClosed: "เดือนเหล่านั้นยังไม่เปิดรับจอง เลือกวันอื่น",
    bookingRoomFullNote: "ห้องนี้เต็ม เลือกห้องอื่น หรือแจ้งวันที่ที่ยืดหยุ่นในหมายเหตุ",
    bookingFixFields: "แก้รายละเอียดที่ไฮไลต์ก่อนส่งคำขอ",
    bookingPayUnavailable: "ชำระออนไลน์ใช้ไม่ได้ชั่วคราว ติดต่อที่พักเพื่อทำการจองให้เสร็จ",
    bookingAvailabilityRetry:
      "ยืนยันห้องว่างตอนนี้ไม่ได้ ลองอีกครั้งในอีกสักครู่ หรือส่งข้อความหาเราหากยังเป็นอยู่",
    bookingAvailabilityDates: "ยืนยันห้องว่างของวันที่เหล่านี้ไม่ได้ กรุณาลองอีกครั้ง",
    bookingRoomFullDates: "ห้องนี้เต็มในวันที่เลือก เลือกห้องอื่นหรือวันอื่น",
    bookingPromoInvalidStay: "ใช้รหัสโปรโมชันนี้กับการเข้าพักนี้ไม่ได้ ลองใหม่หรือจองโดยไม่ใช้รหัส",
    bookingPromoInvalid: "ใช้รหัสโปรโมชันนี้กับการเข้าพักนี้ไม่ได้",
    bookingUnavailable:
      "จองออนไลน์ใช้ไม่ได้ชั่วคราว ติดต่อที่พักเพื่อทำการจอง หรือลองใหม่ภายหลัง",
    bookingSaveFailed:
      "บันทึกการจองตอนนี้ไม่ได้ ลองอีกครั้งในอีกสักครู่ หรือส่งข้อความหาเราหากยังเป็นอยู่",
    bookingSaveRequestFailed: "บันทึกคำขอไม่ได้ ตรวจรายละเอียดการจองหรือลองอีกครั้งในอีกสักครู่",
    bookingCheckoutFailed: "เริ่มชำระเงินตอนนี้ไม่ได้ กรุณาลองอีกครั้งในอีกสักครู่",
    bookingCardStartFailed: "เริ่มชำระด้วยบัตรไม่ได้ กรุณาลองอีกครั้งในอีกสักครู่",
    bookingPayMethodFailed: "อัปเดตวิธีชำระเงินไม่สำเร็จ ลองอีกครั้ง",
    bookingPayUnconfigured: "ยังไม่ได้ตั้งค่าการชำระเงิน",
    bookingPayExpired: "เซสชันชำระเงินหมดอายุ แก้รายละเอียดแล้วลองอีกครั้ง",
    bookingPaySwitchFailed: "เปลี่ยนวิธีชำระเงินไม่ได้ ลองอีกครั้งในอีกสักครู่",
    cancelTooClose: "ยกเลิกออนไลน์ได้เมื่อเหลือมากกว่า 3 วันก่อนเช็คอิน ส่งข้อความหาเรา แล้วเราจะช่วย",
    cancelChangePending: "ยังมีการเปลี่ยนการเข้าพักค้างอยู่ ส่งข้อความหาเราหากต้องการยกเลิกแทน",
    cancelUnavailable: "ยกเลิกการจองนี้ทางออนไลน์ไม่ได้ ส่งข้อความหาเรา แล้วเราจะช่วย",
    cancelRefundFailed: "คืนเงินบัตรอัตโนมัติไม่ได้ ส่งข้อความหาเรา แล้วเราจะจัดการยกเลิกและคืนเงิน",
    cancelFailed: "ยกเลิกตอนนี้ไม่ได้ ส่งข้อความหาเรา แล้วเราจะช่วย",
    chatEnterMessage: "พิมพ์ข้อความก่อนส่ง",
    chatLinkInvalid: "ลิงก์การสนทนานี้ใช้ไม่ได้",
    chatClosedError: "การสนทนานี้ปิดแล้ว",
    chatSendFailed: "ส่งข้อความไม่ได้ ลองอีกครั้ง",
    errorNote: "มีบางอย่างต้องตรวจ",
    errorTitle: "โหลดหน้าจองไม่ได้",
    errorBody: "ลองอีกครั้งในอีกสักครู่ หากยังเป็นอยู่ โทรหาที่พัก แล้วเจ้าหน้าที่จะตรวจห้องว่างให้",
    errorRetry: "ลองโหลดอีกครั้ง",
    follow: "ติดตาม",
    followOn: "ติดตามบน {network}",
    reachUsAria: "ติดต่อเรา",
    nightOne: "คืน",
    nightMany: "คืน",
    photoAltCount: "{alt} (ภาพ {current} จาก {total})",
    photoStatus: "ภาพ {current} จาก {total}",
    roomPhotosAria: "ภาพห้องพัก",
    prevPhoto: "ภาพก่อนหน้า",
    nextPhoto: "ภาพถัดไป",
    choosePhoto: "เลือกภาพ",
    photoThumbs: "ภาพย่อ",
    showPhoto: "แสดงภาพ {current} จาก {total}",
    galleryEmpty: "กำลังเตรียมภาพแกลเลอรี กลับมาดูภาพที่พักได้เร็วๆ นี้",
    closeGallery: "ปิดแกลเลอรี",
    galleryPhotoAlt: "ภาพ {section} {current} ของ {property}",
    galleryLightboxAlt: "ภาพ {current} ของ {property}",
    previous: "ก่อนหน้า",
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

const HOUSE_RULE_TH: Array<[RegExp, string | ((match: RegExpMatchArray) => string)]> = [
  [
    /^Check-in is from (.+) to (.+)\. Email us if you need a later arrival\.?$/i,
    (match) =>
      `เช็คอินได้ตั้งแต่ ${match[1]} ถึง ${match[2]} หากมาถึงช้ากว่านี้ ส่งอีเมลแจ้งเรา`,
  ],
  [/^Check-in is from (.+) to (.+)\.?$/i, (match) => `เช็คอินตั้งแต่ ${match[1]} ถึง ${match[2]}`],
  [
    /^Quiet hours start at (.+) so guests and families can rest\.?$/i,
    (match) => `งดเสียงดังตั้งแต่ ${match[1]} เพื่อให้แขกและครอบครัวได้พักผ่อน`,
  ],
  [/^Quiet hours between (.+) till (.+)\.?$/i, (match) => `งดเสียงดังตั้งแต่ ${match[1]} ถึง ${match[2]}`],
  [/^Breakfast is included/i, "อาหารเช้ารวมอยู่ในทุกการจองที่ยืนยันแล้ว"],
  [
    /^Early check-in and late check out are available\. Please contact us before arrival\.?$/i,
    "เช็คอินก่อนเวลาและเช็คเอาท์ช้าได้ กรุณาติดต่อเราก่อนมาถึง",
  ],
  [
    /^Calling for taxi service or trips arrangement are available please let us know\.?$/i,
    "เรียกแท็กซี่หรือจัดทริปได้ แจ้งเราได้เลย",
  ],
  [/^Luggage storage is free\.?$/i, "ฝากกระเป๋าฟรี"],
  [
    /^Smoking and naked flame not allowed inside all the rooms\. Smoking area only for balcony rooms and garden area downstair\.?$/i,
    "ห้ามสูบบุหรี่และจุดไฟในทุกห้อง สูบบุหรี่ได้เฉพาะระเบียงห้องและสวนชั้นล่าง",
  ],
  [
    /^Automatic key tag will be provided to guest for access the property at anytime\.?$/i,
    "มีคีย์การ์ดอัตโนมัติให้แขกเข้าที่พักได้ตลอดเวลา",
  ],
];

const POLICY_TH: Record<string, string> = {
  "Cancel more than 3 days before check-in for a full refund of your payment. Bank and card processing fees are deducted from the refunded amount. Within 3 days of check-in, the first night is non-refundable.":
    "ยกเลิกก่อนเช็คอินมากกว่า 3 วัน ได้คืนเงินเต็มจำนวน ค่าธรรมเนียมธนาคารและบัตรจะถูกหักจากยอดคืน หากยกเลิกภายใน 3 วันก่อนเช็คอิน คืนแรกไม่คืนเงิน",
  "We use your contact details only to manage your booking and stay. We do not sell guest data.":
    "เราใช้ข้อมูลติดต่อของคุณเพื่อจัดการการจองและการเข้าพักเท่านั้น เราไม่ขายข้อมูลแขก",
  "Full payment is required at the time of booking to reserve your room. Your booking will be confirmed once payment has been received.":
    "ต้องชำระเต็มจำนวนตอนจองเพื่อกันห้อง การจองจะยืนยันเมื่อได้รับเงินแล้ว",
  "Payment in full reserves your room when you book. Staff confirm every reservation.":
    "ชำระเต็มจำนวนเพื่อกันห้องตอนจอง เจ้าหน้าที่จะยืนยันทุกการจอง",
};

function collapseCopy(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function localizeHouseRule(rule: string, locale: Locale): string {
  if (locale !== "th") {
    return rule;
  }

  const trimmed = collapseCopy(rule);
  for (const [pattern, thai] of HOUSE_RULE_TH) {
    const match = trimmed.match(pattern);
    if (match) {
      const translated = typeof thai === "function" ? thai(match) : thai;
      return localizeGuestTimesInText(translated, locale);
    }
  }

  return localizeGuestTimesInText(rule, locale);
}

export function localizeGuestClock(value: string, locale: Locale): string {
  if (locale !== "th") {
    return value;
  }

  const match = value.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)$/i);
  if (!match) {
    return value;
  }

  let hour = Number(match[1]);
  const minute = match[2] ?? "00";
  const meridiem = match[3].toLowerCase();
  if (meridiem === "pm" && hour < 12) {
    hour += 12;
  }
  if (meridiem === "am" && hour === 12) {
    hour = 0;
  }

  return `${String(hour).padStart(2, "0")}:${minute} น.`;
}

export function localizeGuestTimesInText(value: string, locale: Locale): string {
  if (locale !== "th") {
    return value;
  }

  return value.replace(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/gi, (full) =>
    localizeGuestClock(full, locale),
  );
}

const GUEST_VISIBLE_MESSAGE_KEYS: Record<string, GuestCopyKey> = {
  "Message sent. We’ll reply by email as soon as we can.": "contactSuccess",
  "Too many messages from this connection. Please wait a few minutes and try again, or use LINE / WhatsApp / telephone.":
    "contactRateLimit",
  "Please confirm you are human, then try again.": "contactHuman",
  "Check the highlighted fields and try again.": "contactFixFields",
  "Email contact is not set up yet. Please use LINE, WhatsApp, or telephone if they are listed beside the form.":
    "contactEmailUnset",
  "Email contact is temporarily unavailable. Please try LINE, WhatsApp, or telephone, or try again later.":
    "contactEmailDown",
  "We could not send your message. Please try again, or use LINE, WhatsApp, or telephone.":
    "contactSendFailed",
  "Enter your name.": "contactNameRequired",
  "Enter an email we can reply to.": "contactEmailRequired",
  "Enter a valid email address.": "contactEmailInvalid",
  "Phone needs 7+ digits, or leave blank.": "contactPhoneInvalid",
  "Write a short message.": "contactMessageRequired",
  "Please enter the guest name.": "bookingNameRequired",
  "Enter an email address staff can reply to.": "bookingEmailRequired",
  "Enter a phone number we can reach you on.": "bookingPhoneRequired",
  "Enter a valid phone number with at least 7 digits.": "bookingPhoneInvalid",
  "Choose one of the listed rooms.": "bookingRoomRequired",
  "Choose an arrival date.": "bookingArrivalRequired",
  "Choose a departure date.": "bookingDepartureRequired",
  "Departure must be after arrival.": "bookingDepartureAfter",
  "Choose a date that has not passed.": "bookingDatePassed",
  "Those months are not open for booking. Choose other dates.": "bookingMonthsClosed",
  "This room is full. Choose another room or ask about flexible dates in your note.":
    "bookingRoomFullNote",
  "Please fix the highlighted details before sending the request.": "bookingFixFields",
  "Online payment is temporarily unavailable. Please contact the guesthouse to complete your booking.":
    "bookingPayUnavailable",
  "We couldn’t confirm availability just now. Please try again in a moment, or message us if it keeps happening.":
    "bookingAvailabilityRetry",
  "We couldn’t confirm availability for these dates. Please try again.": "bookingAvailabilityDates",
  "This room is full for those dates. Choose another room or different dates.": "bookingRoomFullDates",
  "This promo code can't be used for this stay. Try again or continue without it.":
    "bookingPromoInvalidStay",
  "This promo code can't be used for this stay.": "bookingPromoInvalid",
  "Online booking is temporarily unavailable. Please contact the guesthouse to complete your booking, or try again later.":
    "bookingUnavailable",
  "We couldn’t save this booking just now. Please try again in a moment, or message us if it keeps happening.":
    "bookingSaveFailed",
  "We could not save the request. Check the booking details or try again in a moment.":
    "bookingSaveRequestFailed",
  "We couldn’t start checkout just now. Please try again in a moment.": "bookingCheckoutFailed",
  "We could not start card payment. Please try again in a moment.": "bookingCardStartFailed",
  "Payment method update failed. Try again.": "bookingPayMethodFailed",
  "Payments are not configured yet.": "bookingPayUnconfigured",
  "This payment session expired. Edit details and try again.": "bookingPayExpired",
  "Could not switch payment method. Try again in a moment.": "bookingPaySwitchFailed",
  "This link is not valid.": "linkInvalid",
  "Online cancel is only available more than 3 days before check-in. Message us and we’ll help.":
    "cancelTooClose",
  "A stay change is still pending. Message us if you need to cancel instead.": "cancelChangePending",
  "This booking can’t be cancelled online. Message us and we’ll help.": "cancelUnavailable",
  "We couldn’t refund your card automatically. Message us and we’ll sort the cancel and refund.":
    "cancelRefundFailed",
  "We couldn’t cancel just now. Message us and we’ll help.": "cancelFailed",
  "Enter a message before sending.": "chatEnterMessage",
  "This conversation link is not valid.": "chatLinkInvalid",
  "This conversation is closed.": "chatClosedError",
  "Could not send your message. Try again.": "chatSendFailed",
  "Could not refresh messages.": "chatCouldNotRefresh",
  "Could not load messages.": "chatCouldNotLoad",
};

export function localizeGuestVisibleMessage(message: string, locale: Locale): string {
  if (locale !== "th") {
    return message;
  }

  const key = GUEST_VISIBLE_MESSAGE_KEYS[message];
  if (key) {
    return guestCopy(locale, key);
  }

  const nameLong = message.match(/^Keep your name under (\d+) characters\.$/);
  if (nameLong) {
    return guestCopyReplace(locale, "contactNameLong", { max: nameLong[1] });
  }

  const messageLong = message.match(/^Keep your message under (\d+) characters\.$/);
  if (messageLong) {
    return guestCopyReplace(locale, "contactMessageLong", { max: messageLong[1] });
  }

  return localizeStayChangeMessage(message, locale);
}

export function localizeGuestPolicy(text: string, locale: Locale): string {
  if (locale !== "th") {
    return text;
  }
  return POLICY_TH[collapseCopy(text)] ?? text;
}

const STAY_CHANGE_MESSAGE_KEYS: Record<string, GuestCopyKey> = {
  "This stay can’t be changed online. Message us instead.": "stayChangeCannotChange",
  "Choose a check-in and check-out date.": "stayChangeNeedDates",
  "Those months are not open for booking. Choose other dates.": "stayChangeMonthsClosed",
  "That room is no longer available. Pick another.": "stayChangeRoomGone",
  "This is your current stay. Pick a new room or dates.": "stayChangeSameStay",
  "The price for these dates just changed. Check the new amount and try again.":
    "stayChangePriceChanged",
  "Your stay changed while you were choosing. Reload the page and try again.": "stayChangeStale",
  "We couldn’t refund your card automatically. Message us and we’ll sort it out.":
    "stayChangeRefundFailed",
  "We couldn’t refund your card just now, so your stay is unchanged. Please try again or message us.":
    "stayChangeRefundRetry",
  "That payment method isn’t available right now. Message us to change your stay.":
    "stayChangeMethodUnavailable",
  "Card payments aren’t available right now. Message us to change your stay.":
    "stayChangeCardUnavailable",
  "We couldn’t start the card payment. Please try again.": "stayChangeCardStartFailed",
  "We couldn’t confirm the payment. Message us and we’ll check.": "stayChangeConfirmFailed",
  "Your payment is still processing. We’ll update your stay as soon as it clears.":
    "stayChangePaymentProcessing",
  "Someone booked those nights while you were paying, so your stay is unchanged and we refunded the payment to your card.":
    "stayChangePaidUnavailable",
  "The payment didn’t go through. Your stay is unchanged.": "stayChangePaymentFailed",
  "Pick your dates again.": "stayChangePickDatesAgain",
  "Something went wrong. Your stay is unchanged — please try again.": "stayChangeGenericError",
  "We couldn’t check those dates. Please try again.": "stayChangeQuoteFailed",
  "We couldn’t check availability just now. Please try again.": "stayChangeAvailabilityFailed",
  "Those dates are taken for this room. Pick other dates.": "stayChangeDatesTaken",
};

export function localizeStayChangeMessage(message: string, locale: Locale): string {
  if (locale !== "th") {
    return message;
  }
  const key = STAY_CHANGE_MESSAGE_KEYS[message];
  if (key) {
    return guestCopy(locale, key);
  }
  if (message.startsWith("We could not confirm live availability")) {
    return "ยังยืนยันห้องว่างแบบเรียลไทม์ไม่ได้ ลองอีกครั้งในอีกสักครู่";
  }
  return message;
}
