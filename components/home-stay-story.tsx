import Link from "next/link";
import {
  buildStayStoryCheckInDetails,
  buildStayStoryHeading,
  buildStayStoryLede,
  getGuesthouseLocationLabel,
  isNearThaPhaeGate,
} from "@/lib/home-hero-copy";
import type { Locale } from "@/lib/i18n";
import { guestCopy, guestCopyReplace, localizeHouseRule } from "@/lib/guest-site-copy";
import { THAE_PHAE_GATE_NAME } from "@/lib/tha-phae-seo";

type HomeStayStoryProps = {
  propertyName: string;
  propertyTagline: string;
  addressLine: string | null;
  checkInFrom: string;
  checkInUntil: string;
  houseRules: string[];
  locale?: Locale;
};

export function HomeStayStory({
  propertyName,
  addressLine,
  checkInFrom,
  checkInUntil,
  houseRules,
  locale = "en",
}: HomeStayStoryProps) {
  const locationLabel = getGuesthouseLocationLabel(addressLine, propertyName);
  const heading = buildStayStoryHeading(locationLabel, addressLine, locale);
  const lede = buildStayStoryLede(propertyName, locationLabel, addressLine, locale);
  const visibleHouseRules = houseRules.filter(
    (rule) => !/breakfast/i.test(rule),
  );
  const checkInDetails = buildStayStoryCheckInDetails(
    houseRules,
    checkInFrom,
    checkInUntil,
    locale,
  );

  return (
    <section
      className="section section--stay-story"
      aria-labelledby="stay-story-title"
      id="about"
    >
      <div className="stay-story stay-story--split">
        <div className="stay-story__main">
          <h2 id="stay-story-title">{heading}</h2>
          <p className="stay-story__lede">{lede}</p>
          <p className="stay-story__details">{checkInDetails}</p>
          <p className="stay-story__link-row">
            <Link className="stay-story__gallery-link" href="/location">
              {isNearThaPhaeGate(addressLine)
                ? guestCopyReplace(locale, "locationNear", {
                    place: locale === "th" ? "ประตูท่าแพ" : THAE_PHAE_GATE_NAME,
                  })
                : guestCopy(locale, "findOnMap")}
            </Link>
            <span aria-hidden="true" className="stay-story__link-sep">
              {" · "}
            </span>
            <Link className="stay-story__gallery-link" href="/gallery">
              {guestCopy(locale, "viewGarden")}
            </Link>
          </p>
        </div>
        {visibleHouseRules.length > 0 ? (
          <aside className="stay-story__aside" aria-labelledby="stay-rules-title">
            <h3 id="stay-rules-title">{guestCopy(locale, "houseRules")}</h3>
            <ul>
              {visibleHouseRules.map((rule) => (
                <li key={rule}>{localizeHouseRule(rule, locale)}</li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>
    </section>
  );
}
