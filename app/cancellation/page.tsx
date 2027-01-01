import type { Metadata } from "next";
import Link from "next/link";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy, localizeGuestPolicy } from "@/lib/guest-site-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { buildGuestPageMetadata } from "@/lib/site-metadata";

/** Cancellation copy changes rarely; staff settings save already revalidatePath's this route. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPropertySettings();
  return buildGuestPageMetadata({
    settings,
    path: "/cancellation",
    title: "Cancellation policy",
    description: `How cancellations and refunds work at ${settings.propertyName} for stays booked on this website.`,
  });
}

export default async function CancellationPage({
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
        path="/cancellation"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar
        locale={locale}
        path="/cancellation"
        search={search}
        settings={settings}
        tone="on-dark"
      />

      <section className="section legal-page">
        <p className="section-note">{guestCopy(locale, "cancellationNote")}</p>
        <h1>{guestCopy(locale, "cancellationTitle")}</h1>
        <p>{localizeGuestPolicy(settings.cancellationPolicy, locale)}</p>
        <Link className="button button--secondary" href="/">
          {guestCopy(locale, "backToHome")}
        </Link>
      </section>
      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
