import type { Metadata } from "next";
import Link from "next/link";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy, guestCopyReplace, localizeGuestPolicy } from "@/lib/guest-site-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { buildGuestPageMetadata } from "@/lib/site-metadata";

/** Policy text is edited rarely; staff settings save already revalidatePath's this route. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPropertySettings();
  return buildGuestPageMetadata({
    settings,
    path: "/privacy",
    title: "Privacy policy",
    description: `How ${settings.propertyName} uses the contact details you share when you book or message us.`,
  });
}

export default async function PrivacyPage({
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
        path="/privacy"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar locale={locale} path="/privacy" search={search} settings={settings} tone="on-dark" />

      <section className="section legal-page">
        <p className="section-note">{guestCopy(locale, "privacyNote")}</p>
        <h1>{guestCopy(locale, "privacyTitle")}</h1>
        <p>{localizeGuestPolicy(settings.privacyPolicy, locale)}</p>
        <p>
          {guestCopyReplace(locale, "privacyContact", {
            email: settings.contactEmail ?? guestCopy(locale, "privacyContactFallback"),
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
