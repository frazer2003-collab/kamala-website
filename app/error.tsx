"use client";

import { useEffect, useState } from "react";
import { GUEST_LOCALE_COOKIE } from "@/lib/guest-locale-cookie";
import { guestCopy } from "@/lib/guest-site-copy";
import { isLocale, type Locale } from "@/lib/i18n";

function readClientGuestLocale(): Locale {
  if (typeof document === "undefined") {
    return "en";
  }

  const htmlLang = document.documentElement.lang;
  if (isLocale(htmlLang)) {
    return htmlLang;
  }

  const match = document.cookie.match(new RegExp(`(?:^|; )${GUEST_LOCALE_COOKIE}=([^;]*)`));
  const cookieLocale = match?.[1];
  return isLocale(cookieLocale) ? cookieLocale : "en";
}

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    setLocale(readClientGuestLocale());
  }, []);

  return (
    <main className="site-shell error-state">
      <section className="booking-panel" role="alert">
        <div>
          <p className="section-note">{guestCopy(locale, "errorNote")}</p>
          <h1>{guestCopy(locale, "errorTitle")}</h1>
          <p>{guestCopy(locale, "errorBody")}</p>
        </div>
        <button className="button button--primary" type="button" onClick={reset}>
          {guestCopy(locale, "errorRetry")}
        </button>
      </section>
    </main>
  );
}
