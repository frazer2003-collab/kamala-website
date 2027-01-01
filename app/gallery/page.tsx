import type { Metadata } from "next";
import { GuestPageClosingActions } from "@/components/guest-page-closing-actions";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { PropertyGallery } from "@/components/property-gallery";
import { SiteFooter } from "@/components/site-footer";
import { getGuestGallerySections } from "@/lib/gallery-sections";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy, guestCopyReplace } from "@/lib/guest-site-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { buildGuestPageMetadata } from "@/lib/site-metadata";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPropertySettings();
  const description = settings.showRoomPhotosOnGallery
    ? `Photos of ${settings.propertyName}, a Thai traditional style guesthouse near Tha Pae Gate: wooden rooms, garden and courtyard.`
    : `Photos of ${settings.propertyName}, a Thai traditional style guesthouse near Tha Pae Gate: garden and courtyard.`;
  return buildGuestPageMetadata({
    settings,
    path: "/gallery",
    title: "Photos: Thai Traditional Style Guesthouse, Chiang Mai",
    description,
    absoluteTitle: true,
  });
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(lang);
  const [settings, sections] = await Promise.all([
    getPropertySettings(),
    getGuestGallerySections(locale),
  ]);
  const showRooms = settings.showRoomPhotosOnGallery && sections.some((section) => section.id === "rooms");

  return (
    <main className="guest-site site-shell guest-page gallery-page" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/gallery"
        propertyName={settings.propertyName}
        search={lang ? `lang=${lang}` : ""}
      >
      <GuestTopbar
        current="gallery"
        locale={locale}
        path="/gallery"
        search={lang ? `lang=${lang}` : ""}
        settings={settings}
        tone="on-dark"
      />

      <div className="guest-page__intro gallery-page__intro">
        <p className="section-note">{guestCopy(locale, "galleryNote")}</p>
        <h1>{guestCopyReplace(locale, "galleryTitle", { property: settings.propertyName })}</h1>
        <p>
          {showRooms
            ? guestCopy(locale, "galleryBodyRooms")
            : guestCopy(locale, "galleryBodyPlace")}
        </p>
      </div>

      <PropertyGallery propertyName={settings.propertyName} sections={sections} />

      <GuestPageClosingActions locale={locale} />

      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
