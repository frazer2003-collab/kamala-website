import Link from "next/link";
import { FooterSocials } from "@/components/footer-socials";
import type { Locale } from "@/lib/i18n";
import { guestCopy } from "@/lib/guest-site-copy";
import type { PropertySettings } from "@/lib/property-settings";
import { formatPropertyTagline } from "@/lib/property-brand";
import "@/app/footer-socials.css";

export function SiteFooter({
  settings,
  locale = "en",
}: {
  settings: PropertySettings;
  locale?: Locale;
}) {
  const tagline = formatPropertyTagline(settings.propertyName, settings.propertyTagline);

  return (
    <footer className="site-footer site-footer--elevate">
      <div className="site-shell site-footer__shell">
        <FooterSocials settings={settings} />
        <div className="site-footer__inner">
          <div className="site-footer__place">
            <p className="site-footer__brand">{settings.propertyName}</p>
            {tagline ? <p className="site-footer__tagline">{tagline}</p> : null}
            {settings.addressLine ? (
              <p className="site-footer__address">{settings.addressLine}</p>
            ) : null}
          </div>
          <nav aria-label={guestCopy(locale, "footerNavLabel")} className="site-footer__nav">
            <Link href="/gallery">{guestCopy(locale, "navGallery")}</Link>
            <Link href="/#rooms">{guestCopy(locale, "navRooms")}</Link>
            <Link href="/location">{guestCopy(locale, "navLocation")}</Link>
            <Link href="/contact">{guestCopy(locale, "navContact")}</Link>
            <Link href="/cancellation">{guestCopy(locale, "navCancellation")}</Link>
            <Link className="site-footer__staff" href="/staff/login">
              {guestCopy(locale, "navStaff")}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
