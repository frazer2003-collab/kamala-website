"use client";

import { createContext, useContext, useEffect } from "react";
import { writeGuestLocaleCookie } from "@/lib/guest-locale-cookie";
import type { Locale } from "@/lib/i18n";

const GuestLocaleContext = createContext<Locale>("en");

export function GuestLocaleProvider({
  locale,
  persist,
  children,
}: {
  locale: Locale;
  persist: boolean;
  children: React.ReactNode;
}) {
  useEffect(() => {
    document.documentElement.lang = locale === "th" ? "th" : "en";
    if (persist) {
      writeGuestLocaleCookie(locale);
    }
  }, [locale, persist]);

  return <GuestLocaleContext.Provider value={locale}>{children}</GuestLocaleContext.Provider>;
}

export function useGuestLocale(): Locale {
  return useContext(GuestLocaleContext);
}
