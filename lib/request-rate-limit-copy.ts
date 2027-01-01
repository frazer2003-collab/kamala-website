import type { Locale } from "@/lib/i18n";
import type { StaffLocale } from "@/lib/staff-i18n";

const guestCopy = {
  en: {
    generic:
      "Too many requests from this connection. Please wait a few minutes and try again.",
    contact:
      "Too many messages from this connection. Please wait a few minutes and try again, or use LINE / WhatsApp / telephone.",
    search:
      "Too many date searches from this connection. Please wait a few minutes and try again.",
  },
  th: {
    generic:
      "มีการส่งคำขอจากเครือข่ายนี้มากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง",
    contact:
      "ส่งข้อความจากเครือข่ายนี้มากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง หรือใช้ LINE / WhatsApp / โทรศัพท์",
    search:
      "ค้นหาวันที่จากเครือข่ายนี้มากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง",
  },
} as const;

const staffCopy = {
  en: {
    login:
      "Too many sign-in attempts from this connection. Please wait a few minutes and try again.",
    passcode:
      "Too many passcode attempts from this connection. Please wait a few minutes and try again.",
  },
  th: {
    login:
      "พยายามเข้าสู่ระบบจากเครือข่ายนี้มากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง",
    passcode:
      "ใส่รหัสผ่านจากเครือข่ายนี้มากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง",
  },
} as const;

export function guestRateLimitMessage(
  locale: Locale,
  kind: keyof (typeof guestCopy)["en"] = "generic",
) {
  return guestCopy[locale][kind];
}

export function staffRateLimitMessage(
  locale: StaffLocale,
  kind: keyof (typeof staffCopy)["en"] = "login",
) {
  return staffCopy[locale][kind];
}
