/**
 * THESIS: A quiet contact desk — write the house by email first; chat and call
 * wait beside the form. Refuses icon-tile channel grids and booking-form chrome.
 * OWN-WORLD: Guest-page shell, maroon Send, muted side rail; Trusted Counter.
 * STORY: Guest sends a short note (or opens LINE / WhatsApp / phone) and trusts
 * a reply will come.
 * FIRST VIEWPORT: Intro → form (~2/3) + Reach us also (~1/3); mobile stacks form first.
 * FORM: Operate desk — shaped contact brief; polish-before-build contract.
 */
import type { Metadata } from "next";
import { ContactChannels } from "@/components/contact-channels";
import { ContactForm } from "@/components/contact-form";
import { GuestPageClosingActions } from "@/components/guest-page-closing-actions";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { SiteFooter } from "@/components/site-footer";
import { getTurnstileSiteKey } from "@/lib/contact-spam";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy } from "@/lib/guest-site-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { buildGuestPageMetadata } from "@/lib/site-metadata";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPropertySettings();
  return buildGuestPageMetadata({
    settings,
    path: "/contact",
    title: "Contact",
    description: `Contact ${settings.propertyName}, a Thai traditional style guesthouse near Tha Phae Gate, by email, LINE, WhatsApp or phone.`,
  });
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(lang);
  const settings = await getPropertySettings();
  const canEmail = Boolean(settings.contactEmail?.trim());
  const turnstileSiteKey = getTurnstileSiteKey();
  const search = lang ? `lang=${lang}` : "";

  return (
    <main className="guest-site site-shell guest-page contact-page" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/contact"
        propertyName={settings.propertyName}
        search={search}
      >
      <GuestTopbar
        current="contact"
        locale={locale}
        path="/contact"
        search={search}
        settings={settings}
        tone="on-dark"
      />

      <div className="guest-page__intro contact-page__intro">
        <p className="section-note">{guestCopy(locale, "contactNote")}</p>
        <h1>{guestCopy(locale, "contactTitle")}</h1>
        <p>{guestCopy(locale, "contactBody")}</p>
      </div>

      <div className="contact-page__desk">
        <section
          aria-labelledby="contact-form-title"
          className="contact-page__form-panel"
        >
          <h2 className="sr-only" id="contact-form-title">
            {guestCopy(locale, "emailMessage")}
          </h2>
          <ContactForm
            canEmail={canEmail}
            propertyName={settings.propertyName}
            turnstileSiteKey={turnstileSiteKey}
          />
        </section>
        <ContactChannels locale={locale} settings={settings} />
      </div>

      <GuestPageClosingActions locale={locale} />

      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
