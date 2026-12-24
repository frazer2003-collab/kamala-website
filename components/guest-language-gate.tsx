"use client";

import Image from "next/image";
import "@/app/guest-language.css";
import { languageChoiceHref, writeGuestLocaleCookie } from "@/lib/guest-locale-cookie";
import { guestCopy } from "@/lib/guest-site-copy";
import type { Locale } from "@/lib/i18n";

type GuestLanguageGateProps = {
  propertyName: string;
  path: string;
  search?: string;
};

export function GuestLanguageGate({
  propertyName,
  path,
  search = "",
}: GuestLanguageGateProps) {
  function choose(locale: Locale, href: string) {
    writeGuestLocaleCookie(locale);
    if (href === "/") {
      window.location.assign("/");
    }
  }

  return (
    <div
      aria-labelledby="guest-language-title"
      aria-modal="true"
      className="guest-language-gate"
      role="dialog"
    >
      <div className="guest-language-gate__panel">
        <Image
          alt=""
          className="guest-language-gate__logo"
          height={64}
          priority
          src="/guesthouse-logo.png"
          width={96}
        />
        <p className="guest-language-gate__brand">{propertyName}</p>
        <h1 id="guest-language-title">
          <span lang="en">{guestCopy("en", "chooseLanguage")}</span>
          <span lang="th">{guestCopy("th", "chooseLanguageTh")}</span>
        </h1>
        <div className="guest-language-gate__choices">
          <a
            className="button button--secondary"
            href={languageChoiceHref(path, search, "en")}
            hrefLang="en"
            lang="en"
            onClick={(event) => {
              const href = languageChoiceHref(path, search, "en");
              choose("en", href);
              if (href === "/") {
                event.preventDefault();
              }
            }}
          >
            English
          </a>
          <a
            className="button button--secondary"
            href={languageChoiceHref(path, search, "th")}
            hrefLang="th"
            lang="th"
            onClick={(event) => {
              const href = languageChoiceHref(path, search, "th");
              choose("th", href);
              if (href === "/") {
                event.preventDefault();
              }
            }}
          >
            ไทย
          </a>
        </div>
      </div>
    </div>
  );
}
