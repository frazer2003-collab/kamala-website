"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { GuestLanguageSwitch } from "@/components/guest-language-switch";
import type { Locale } from "@/lib/i18n";
import { guestCopy } from "@/lib/guest-site-copy";
import type { PropertySettings } from "@/lib/property-settings";

type GuestTopbarHomeProps = {
  settings: PropertySettings;
  locale?: Locale;
  path?: string;
  search?: string;
};

export function GuestTopbarHome({
  settings,
  locale = "en",
  path = "/",
  search = "",
}: GuestTopbarHomeProps) {
  const navId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const sentinelRef = useRef<HTMLSpanElement>(null);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry) {
        setScrolled(!entry.isIntersecting);
      }
    });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeMenu, menuOpen]);

  useEffect(() => {
    document.documentElement.classList.toggle("home-topbar-menu-open", menuOpen);
    return () => {
      document.documentElement.classList.remove("home-topbar-menu-open");
    };
  }, [menuOpen]);

  const overHero = !scrolled && !menuOpen;

  const headerClassName = [
    "topbar",
    "topbar--home",
    scrolled ? "topbar--scrolled" : "",
    menuOpen ? "topbar--menu-open" : "",
    overHero ? "topbar--over-hero" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <span aria-hidden="true" className="topbar__scroll-sentinel" ref={sentinelRef} />
      <header className={headerClassName} aria-label={guestCopy(locale, "mainNavLabel")}>
        <div className="topbar__row">
          <GuestLanguageSwitch locale={locale} path={path} search={search} />
          <Link
            aria-current="page"
            className="brand brand--logo topbar__brand"
            href="/"
            onClick={closeMenu}
          >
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

          <div className="topbar__mobile-actions">
            <button
              aria-controls={navId}
              aria-expanded={menuOpen}
              className="topbar__menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              type="button"
            >
              <span aria-hidden="true" className="topbar__menu-icon" />
              <span className="sr-only">
                {menuOpen ? guestCopy(locale, "closeMenu") : guestCopy(locale, "openMenu")}
              </span>
            </button>
          </div>
        </div>

        <nav aria-label={guestCopy(locale, "navLabel")} className="topbar__nav" id={navId}>
          <div className="topbar__nav-primary">
            <Link href="/gallery" onClick={closeMenu}>
              {guestCopy(locale, "navGallery")}
            </Link>
            <Link href="/location" onClick={closeMenu}>
              {guestCopy(locale, "navLocation")}
            </Link>
            <Link href="/contact" onClick={closeMenu}>
              {guestCopy(locale, "navContact")}
            </Link>
          </div>

          {settings.lineUrl || settings.whatsappUrl ? (
            <>
              <div aria-hidden="true" className="topbar__nav-divider" />
              <div className="topbar__nav-secondary">
                {settings.lineUrl ? (
                  <a
                    className="topbar__nav-external"
                    href={settings.lineUrl}
                    onClick={closeMenu}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    LINE
                    <span className="sr-only"> {guestCopy(locale, "opensNewTab")}</span>
                  </a>
                ) : null}
                {settings.whatsappUrl ? (
                  <a
                    className="topbar__nav-external"
                    href={settings.whatsappUrl}
                    onClick={closeMenu}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    WhatsApp
                    <span className="sr-only"> {guestCopy(locale, "opensNewTab")}</span>
                  </a>
                ) : null}
              </div>
            </>
          ) : null}
        </nav>
      </header>
    </>
  );
}
