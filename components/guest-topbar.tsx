import Image from "next/image";
import Link from "next/link";
import { GuestLanguageSwitch } from "@/components/guest-language-switch";
import { GuestTopbarHome } from "@/components/guest-topbar-home";
import type { Locale } from "@/lib/i18n";
import { guestCopy } from "@/lib/guest-site-copy";
import type { PropertySettings } from "@/lib/property-settings";
import "@/app/home-topbar.css";

type GuestTopbarProps = {
  settings: PropertySettings;
  current?: "home" | "gallery" | "tours" | "location" | "contact";
  tone?: "default" | "on-dark";
  variant?: "default" | "home";
  locale?: Locale;
  path?: string;
  search?: string;
};

export function GuestTopbar({
  settings,
  current,
  tone = "default",
  variant = "default",
  locale = "en",
  path = "/",
  search = "",
}: GuestTopbarProps) {
  if (variant === "home") {
    return (
      <GuestTopbarHome
        locale={locale}
        path={path}
        search={search}
        settings={settings}
      />
    );
  }

  return (
    <header
      className={tone === "on-dark" ? "topbar topbar--on-dark" : "topbar"}
      aria-label={guestCopy(locale, "mainNavLabel")}
    >
      <Link className="brand brand--logo" href="/">
        <Image
          alt=""
          aria-hidden
          className="brand__logo"
          height={47}
          src="/guesthouse-logo.png"
          width={70}
        />
        <span className="brand__name">
          <strong>{settings.propertyName}</strong>
        </span>
      </Link>
      <nav className="topbar__nav" aria-label={guestCopy(locale, "navLabel")}>
        <GuestLanguageSwitch locale={locale} path={path} search={search} />
        <Link aria-current={current === "gallery" ? "page" : undefined} href="/gallery">
          {guestCopy(locale, "navGallery")}
        </Link>
        <Link aria-current={current === "location" ? "page" : undefined} href="/location">
          {guestCopy(locale, "navLocation")}
        </Link>
        <Link aria-current={current === "contact" ? "page" : undefined} href="/contact">
          {guestCopy(locale, "navContact")}
        </Link>
        {settings.lineUrl ? (
          <a href={settings.lineUrl} rel="noopener noreferrer" target="_blank">
            LINE
          </a>
        ) : null}
        {settings.whatsappUrl ? (
          <a href={settings.whatsappUrl} rel="noopener noreferrer" target="_blank">
            WhatsApp
          </a>
        ) : null}
      </nav>
    </header>
  );
}
