import { Suspense } from "react";
import { HomeDateSearch } from "@/components/home-date-search";
import { HomeHeroIntro, HomeHeroLede } from "@/components/home-hero-intro";
import type { Locale } from "@/lib/i18n";
import { guestCopy } from "@/lib/guest-site-copy";

type HomeDateSearchSectionProps = {
  arrival?: string;
  departure?: string;
  propertyName: string;
  propertyTagline: string;
  addressLine: string | null;
  dateError?: boolean;
  locale?: Locale;
  openMonths?: readonly string[];
  searchLimitedMessage?: string | null;
};

export function HomeDateSearchSection({
  arrival,
  departure,
  propertyName,
  propertyTagline,
  addressLine,
  dateError,
  locale = "en",
  openMonths = [],
  searchLimitedMessage = null,
}: HomeDateSearchSectionProps) {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="hero-atmosphere hero-atmosphere--elevate"
      id="dates"
    >
      <div className="hero-atmosphere__copy">
        <HomeHeroIntro addressLine={addressLine} locale={locale} propertyName={propertyName} />
        <HomeHeroLede
          addressLine={addressLine}
          locale={locale}
          propertyName={propertyName}
          propertyTagline={propertyTagline}
        />
      </div>
      <div className="hero-atmosphere__search">
        <p className="hero-atmosphere__search-label" id="home-dates-label">
          {guestCopy(locale, "checkDates")}
        </p>
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="hero-atmosphere__skeleton hero-atmosphere__skeleton--search"
            />
          }
        >
          <HomeDateSearch
            arrival={arrival}
            openMonths={openMonths}
            dateError={dateError}
            departure={departure}
            searchLimitedMessage={searchLimitedMessage}
          />
        </Suspense>
      </div>
    </section>
  );
}
