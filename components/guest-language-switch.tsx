"use client";

import Link from "next/link";
import "@/app/guest-language.css";
import { languageChoiceHref, writeGuestLocaleCookie } from "@/lib/guest-locale-cookie";
import { guestCopy } from "@/lib/guest-site-copy";
import type { Locale } from "@/lib/i18n";

type GuestLanguageSwitchProps = {
  locale: Locale;
  path: string;
  search?: string;
};

export function GuestLanguageSwitch({
  locale,
  path,
  search = "",
}: GuestLanguageSwitchProps) {
  function choose(next: Locale) {
    writeGuestLocaleCookie(next);
  }

  return (
    <nav aria-label={guestCopy(locale, "languageChoice")} className="guest-language-switch">
      <Link
        aria-current={locale === "en" ? "true" : undefined}
        href={languageChoiceHref(path, search, "en")}
        hrefLang="en"
        lang="en"
        onClick={() => choose("en")}
      >
        EN
      </Link>
      <Link
        aria-current={locale === "th" ? "true" : undefined}
        href={languageChoiceHref(path, search, "th")}
        hrefLang="th"
        lang="th"
        onClick={() => choose("th")}
      >
        ไทย
      </Link>
    </nav>
  );
}
