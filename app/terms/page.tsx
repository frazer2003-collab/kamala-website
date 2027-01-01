import type { Metadata } from "next";
import Link from "next/link";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { readGuestLanguage } from "@/lib/guest-locale";
import {
  guestCopy,
  guestCopyReplace,
  localizeGuestClock,
  localizeGuestPolicy,
} from "@/lib/guest-site-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { buildGuestPageMetadata } from "@/lib/site-metadata";

/** Booking terms change rarely; staff settings save already revalidatePath's this route. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPropertySettings();
  return buildGuestPageMetadata({
    settings,
    path: "/terms",
    title: "Booking terms",
    description: `Booking terms for ${settings.propertyName}: payment, check-in times and quiet hours for stays booked on this website.`,
  });
}

export default async function TermsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(lang);
  const settings = await getPropertySettings();
  const search = lang ? `lang=${lang}` : "";

  return (
    <main className="guest-site site-shell" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/terms"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar locale={locale} path="/terms" search={search} settings={settings} tone="on-dark" />

      <section className="section legal-page">
        <p className="section-note">{guestCopy(locale, "termsNote")}</p>
        <h1>{guestCopy(locale, "termsTitle")}</h1>
        <p>{localizeGuestPolicy(settings.termsSummary, locale)}</p>
        <p>
          {guestCopyReplace(locale, "termsTimes", {
            from: localizeGuestClock(settings.checkInFrom, locale),
            until: localizeGuestClock(settings.checkInUntil, locale),
            quiet: localizeGuestClock(settings.quietHours, locale),
          })}
        </p>
        <Link className="button button--secondary" href="/">
          {guestCopy(locale, "backToHome")}
        </Link>
      </section>
      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
