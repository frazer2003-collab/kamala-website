import type { Locale } from "@/lib/i18n";
import { guestAssurances, guestCopy } from "@/lib/guest-site-copy";

/**
 * Guest perks at the counter — display-serif phrases, quiet rail.
 * Not amenity icon cards (DESIGN.md anti-pattern).
 */
export function HomeStayAssurances({ locale = "en" }: { locale?: Locale }) {
  return (
    <section className="home-stay-assurances home-stay-assurances--elevate" aria-label={guestCopy(locale, "guestBenefits")}>
      <ul className="home-stay-assurances-list">
        {guestAssurances(locale).map(({ accent, rest, detail }) => (
          <li key={`${accent}-${rest}`}>
            <p className="home-stay-assurances-phrase">
              <span className="home-stay-assurances-accent">{accent}</span>{" "}
              <span className="home-stay-assurances-rest">{rest}</span>
            </p>
            <p className="home-stay-assurances-detail">{detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
