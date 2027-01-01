"use client";

import { OptimizedImage } from "@/components/optimized-image";
import { useGuestLocale } from "@/components/guest-locale-provider";
import type { Tour } from "@/lib/content";
import { guestCopy, guestCopyReplace } from "@/lib/guest-site-copy";
import { guestTourDisplay, guestTourLinkLabel } from "@/lib/guest-tour-copy";

type ToursCatalogProps = {
  tours: Tour[];
  propertyName: string;
};

export function ToursCatalog({ tours, propertyName }: ToursCatalogProps) {
  const locale = useGuestLocale();

  if (tours.length === 0) {
    return (
      <div className="tours-empty">
        <h2>{guestCopy(locale, "toursComingSoon")}</h2>
        <p>{guestCopy(locale, "toursComingSoonBody")}</p>
      </div>
    );
  }

  return (
    <section aria-label={guestCopy(locale, "toursAvailable")} className="tours-catalog">
      <div className="tours-grid">
        {tours.map((tour, index) => {
          const display = guestTourDisplay(tour, locale);
          const ctaHref = tour.linkUrl?.trim() || null;
          const rawCta = tour.linkLabel?.trim() || "Enquire";
          const ctaLabel =
            rawCta === "Ask the front desk" || rawCta === "Enquire"
              ? guestCopy(locale, "arrangeFrontDesk")
              : guestTourLinkLabel(rawCta, locale);
          const isExternal = Boolean(ctaHref?.startsWith("http"));

          return (
            <article
              className={`tour-card ${index === 0 ? "tour-card--feature" : ""}`.trim()}
              key={tour.id}
            >
              <div className="tour-card__media">
                {tour.imageUrl ? (
                  <OptimizedImage
                    alt=""
                    className="tour-card__image"
                    fill
                    priority={index < 2}
                    sizes="(max-width: 640px) 7rem, (max-width: 960px) 9rem, 10.5rem"
                    src={tour.imageUrl}
                  />
                ) : (
                  <div aria-hidden="true" className="tour-card__placeholder">
                    <span>{display.title.charAt(0)}</span>
                  </div>
                )}
              </div>

              <div className="tour-card__body">
                <div className="tour-card__copy">
                  <h2>{display.title}</h2>
                  {display.durationLabel || display.priceLabel ? (
                    <div className="tour-card__meta">
                      {display.durationLabel ? (
                        <span className="tour-card__duration">{display.durationLabel}</span>
                      ) : null}
                      {display.priceLabel ? (
                        <p className="tour-card__price">{display.priceLabel}</p>
                      ) : null}
                    </div>
                  ) : null}
                  <p className="tour-card__summary">{display.summary}</p>
                </div>
              </div>

              {ctaHref ? (
                isExternal ? (
                  <a
                    className="button button--primary tour-card__cta"
                    href={ctaHref}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <span className="sr-only">{guestCopy(locale, "opensNewTab")} </span>
                    {ctaLabel}
                  </a>
                ) : (
                  <a className="button button--primary tour-card__cta" href={ctaHref}>
                    {ctaLabel}
                  </a>
                )
              ) : (
                <p className="tour-card__enquire">{ctaLabel}</p>
              )}
            </article>
          );
        })}
      </div>

      <p className="tours-catalog__note">
        {guestCopyReplace(locale, "toursBookAhead", { property: propertyName })}
      </p>
    </section>
  );
}
