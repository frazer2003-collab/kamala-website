import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { guestCopy } from "@/lib/guest-site-copy";

/** Shared closing CTA for guest content pages (gallery, location, contact). */
export function GuestPageClosingActions({ locale = "en" }: { locale?: Locale }) {
  return (
    <div className="guest-page__actions">
      <Link className="button button--primary" href="/">
        {guestCopy(locale, "backToHome")}
      </Link>
    </div>
  );
}
