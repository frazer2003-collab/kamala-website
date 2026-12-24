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
  function choose(next: Locale, href: string) {
    writeGuestLocaleCookie(next);
    if (href === "/" && next !== locale) {
      window.location.assign("/");
    }
  }

  const englishHref = languageChoiceHref(path, search, "en");
  const thaiHref = languageChoiceHref(path, search, "th");

  return (
    <nav aria-label={guestCopy(locale, "languageChoice")} className="guest-language-switch">
      <Link
        aria-current={locale === "en" ? "true" : undefined}
        href={englishHref}
        hrefLang="en"
        lang="en"
        onClick={(event) => {
          choose("en", englishHref);
          if (englishHref === "/" && locale !== "en") {
            event.preventDefault();
          }
        }}
      >
        EN
      </Link>
      <Link
        aria-current={locale === "th" ? "true" : undefined}
        href={thaiHref}
        hrefLang="th"
        lang="th"
        onClick={(event) => {
          choose("th", thaiHref);
          if (thaiHref === "/" && locale !== "th") {
            event.preventDefault();
          }
        }}
      >
        ไทย
      </Link>
    </nav>
  );
}
