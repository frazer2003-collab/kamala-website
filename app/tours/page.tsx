import type { Metadata } from "next";
import Link from "next/link";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { ToursCatalog } from "@/components/tours-catalog";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy } from "@/lib/guest-site-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { buildGuestPageMetadata } from "@/lib/site-metadata";
import { getPublicTours } from "@/lib/tours";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPropertySettings();
  return buildGuestPageMetadata({
    settings,
    path: "/tours",
    title: "Tours",
    description: `Chiang Mai tours from ${settings.propertyName}, a Thai traditional style guesthouse near Tha Pae Gate: temples, cooking and day trips.`,
  });
}

export default async function ToursPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(lang);
  const [settings, tours] = await Promise.all([getPropertySettings(), getPublicTours()]);
  const search = lang ? `lang=${lang}` : "";

  return (
    <main className="guest-site site-shell guest-page tours-page" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/tours"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar
        current="tours"
        locale={locale}
        path="/tours"
        search={search}
        settings={settings}
        tone="on-dark"
      />

      <div className="tours-page__stack">
        <div className="guest-page__intro tours-page__intro">
          <p className="section-note">{guestCopy(locale, "toursNote")}</p>
          <h1>{guestCopy(locale, "toursTitle")}</h1>
          <p>{guestCopy(locale, "toursBody")}</p>
        </div>

        <ToursCatalog propertyName={settings.propertyName} tours={tours} />

        <div className="guest-page__actions tours-page__actions">
          <Link className="button button--secondary" href="/">
            {guestCopy(locale, "backToHome")}
          </Link>
          <Link className="button button--primary" href="/#booking">
            {guestCopy(locale, "requestStay")}
          </Link>
        </div>
      </div>

      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
