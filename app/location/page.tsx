import type { Metadata } from "next";
import { GuestPageClosingActions } from "@/components/guest-page-closing-actions";
import { GuestPageFrame } from "@/components/guest-page-frame";
import { GuestTopbar } from "@/components/guest-topbar";
import { PropertyLocation } from "@/components/property-location";
import { SiteFooter } from "@/components/site-footer";
import { buildHomePageDescription, buildLocationPageJsonLd } from "@/lib/home-seo";
import { buildGuestPageMetadata, getMetadataBase } from "@/lib/site-metadata";
import { readGuestLanguage } from "@/lib/guest-locale";
import { guestCopy, guestCopyReplace, guestNearbyPlaces } from "@/lib/guest-site-copy";
import { getPropertySettings } from "@/lib/property-settings";
import { getPublicRooms } from "@/lib/rooms";
import {
  buildThaPhaeLocationDescription,
  buildThaPhaeLocationFaq,
  GUESTHOUSE_GEO,
  GUESTHOUSE_MAPS_URL,
  GUESTHOUSE_THAI_ADDRESS,
  GUESTHOUSE_THAI_NAME,
  isThaPhaeSeoContext,
  THA_PHAE_LOCATION_H1,
  THA_PHAE_LOCATION_TITLE,
  THA_PHAE_THAI_FAQ,
} from "@/lib/tha-phae-seo";
import { getGuesthouseLocationLabel } from "@/lib/home-hero-copy";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPropertySettings();
  const locationLabel = getGuesthouseLocationLabel(
    settings.addressLine,
    settings.propertyName,
  );
  const nearThaPhae = isThaPhaeSeoContext(locationLabel, settings.addressLine);

  if (!nearThaPhae) {
    return buildGuestPageMetadata({
      settings,
      path: "/location",
      title: "Location",
      description: buildHomePageDescription(settings),
    });
  }

  return buildGuestPageMetadata({
    settings,
    path: "/location",
    title: THA_PHAE_LOCATION_TITLE,
    description: buildThaPhaeLocationDescription(settings.propertyName),
    absoluteTitle: true,
  });
}

export default async function LocationPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const { locale, explicit } = await readGuestLanguage(lang);
  const search = lang ? `lang=${lang}` : "";
  const settings = await getPropertySettings();
  const locationLabel = getGuesthouseLocationLabel(
    settings.addressLine,
    settings.propertyName,
  );
  const nearThaPhae = isThaPhaeSeoContext(locationLabel, settings.addressLine);

  if (!nearThaPhae) {
    return (
      <main className="guest-site site-shell guest-page location-page" lang={locale}>
        <GuestPageFrame
          explicit={explicit}
          locale={locale}
          path="/location"
          propertyName={settings.propertyName}
          search={search}
        >
        <GuestTopbar
          current="location"
          locale={locale}
          path="/location"
          search={search}
          settings={settings}
          tone="on-dark"
        />
        <div className="guest-page__intro location-page__intro">
          <p className="section-note">{guestCopy(locale, "locationNote")}</p>
          <h1>{guestCopyReplace(locale, "locationFind", { property: settings.propertyName })}</h1>
          <p>
            {guestCopyReplace(locale, "locationVisit", {
              property: settings.propertyName,
              place: locationLabel,
            })}
          </p>
        </div>
        <section className="location-page__details" aria-labelledby="location-details-title">
          <h2 id="location-details-title">{guestCopy(locale, "howToFind")}</h2>
          <PropertyLocation
            addressLine={settings.addressLine}
            contactPhone={settings.contactPhone}
            locale={locale}
          />
        </section>
        <GuestPageClosingActions locale={locale} />
        <SiteFooter locale={locale} settings={settings} />
        </GuestPageFrame>
      </main>
    );
  }

  const faq = buildThaPhaeLocationFaq(settings);
  const rooms = await getPublicRooms();
  const jsonLd = buildLocationPageJsonLd(settings, rooms, getMetadataBase()?.origin ?? null);

  return (
    <main className="guest-site site-shell guest-page location-page" lang={locale}>
      <GuestPageFrame
        explicit={explicit}
        locale={locale}
        path="/location"
        propertyName={settings.propertyName}
        search={search}
      >
      {jsonLd.map((graph, index) => (
        <script
          dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
          key={index}
          type="application/ld+json"
        />
      ))}
      <GuestTopbar
        current="location"
        locale={locale}
        path="/location"
        search={search}
        settings={settings}
        tone="on-dark"
      />

      <div className="guest-page__intro location-page__intro">
        <p className="section-note">{guestCopy(locale, "locationNote")}</p>
        <h1>{locale === "th" ? "เกสต์เฮาส์ใกล้ประตูท่าแพ เชียงใหม่" : THA_PHAE_LOCATION_H1}</h1>
        <p>
          {guestCopyReplace(locale, "locationIntro", { property: settings.propertyName })}
        </p>
      </div>

      <section className="location-page__details" aria-labelledby="location-details-title">
        <h2 id="location-details-title">{guestCopy(locale, "howToFind")}</h2>
        <PropertyLocation
          addressLine={settings.addressLine}
          contactPhone={settings.contactPhone}
          coordinates={GUESTHOUSE_GEO}
          locale={locale}
          mapsUrl={GUESTHOUSE_MAPS_URL}
          showMap
        />
      </section>

      <section className="location-page__nearby" aria-labelledby="location-nearby-title">
        <h2 id="location-nearby-title">{guestCopy(locale, "nearby")}</h2>
        <p>{guestCopy(locale, "nearbyIntro")}</p>
        <table className="location-page__distances">
          <thead>
            <tr>
              <th scope="col">{guestCopy(locale, "place")}</th>
              <th scope="col">{guestCopy(locale, "distance")}</th>
              <th scope="col">{guestCopy(locale, "gettingThere")}</th>
            </tr>
          </thead>
          <tbody>
            {guestNearbyPlaces(locale).map((place) => (
              <tr key={place.name}>
                <th scope="row">{place.name}</th>
                <td>{place.distance}</td>
                <td>{place.travel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="location-page__arrive" aria-labelledby="location-arrive-title">
        <h2 id="location-arrive-title">{guestCopy(locale, "gettingHere")}</h2>
        <dl className="location-page__routes">
          <div>
            <dt>{guestCopy(locale, "fromAirport")}</dt>
            <dd>{guestCopy(locale, "fromAirportBody")}</dd>
          </div>
          <div>
            <dt>{guestCopy(locale, "fromRail")}</dt>
            <dd>{guestCopy(locale, "fromRailBody")}</dd>
          </div>
          <div>
            <dt>{guestCopy(locale, "fromBus")}</dt>
            <dd>{guestCopy(locale, "fromBusBody")}</dd>
          </div>
        </dl>
        <div className="location-page__driver">
          <p>{guestCopy(locale, "showDriver")}</p>
          <p className="location-page__driver-address" lang="th">
            <strong>{GUESTHOUSE_THAI_NAME}</strong>
            <br />
            {GUESTHOUSE_THAI_ADDRESS}
          </p>
          <p>
            {guestCopy(locale, "orSay")}{" "}
            <a href={GUESTHOUSE_MAPS_URL} rel="noopener noreferrer" target="_blank">
              {guestCopy(locale, "mapsPin")}
            </a>
            .
          </p>
        </div>
      </section>

      <section className="location-page__area" aria-labelledby="location-area-title">
        <h2 id="location-area-title">{guestCopy(locale, "areaTitle")}</h2>
        <p>{guestCopy(locale, "areaBody1")}</p>
        <p>{guestCopy(locale, "areaBody2")}</p>
      </section>

      {locale === "en" ? (
      <section className="location-page__faq" aria-labelledby="location-faq-title">
        <h2 id="location-faq-title">{guestCopy(locale, "faqTitle")}</h2>
        <dl className="location-page__faq-list">
          {faq.map((item) => (
            <div key={item.question}>
              <dt>{item.question}</dt>
              <dd>{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      ) : null}

      <section className="location-page__faq" aria-labelledby="location-thai-title" lang="th">
        <h2 id="location-thai-title">{guestCopy("th", "faqTitle")}</h2>
        <p>
          {GUESTHOUSE_THAI_NAME} เกสท์เฮาส์สไตล์ไทยดั้งเดิม ตั้งอยู่ที่{" "}
          {GUESTHOUSE_THAI_ADDRESS} ห่างจากประตูท่าแพประมาณ 100 เมตร ใกล้ถนนคนเดินท่าแพและไนท์บาซาร์
        </p>
        <dl className="location-page__faq-list">
          {THA_PHAE_THAI_FAQ.map((item) => (
            <div key={item.question}>
              <dt>{item.question}</dt>
              <dd>{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <GuestPageClosingActions locale={locale} />

      <SiteFooter locale={locale} settings={settings} />
      </GuestPageFrame>
    </main>
  );
}
