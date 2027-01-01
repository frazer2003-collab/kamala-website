import Link from "next/link";
import { StaffHeroImageField } from "@/components/staff-hero-image-field";
import { StaffPropertySettingsForm } from "@/components/staff-property-settings-form";
import { StaffSettingsNav } from "@/components/staff-settings-nav";
import { StaffShell } from "@/components/staff-shell";
import { getPropertySettings } from "@/lib/property-settings";
import { requireStaffSensitiveAccess } from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { hasStaffSupabaseConfig } from "@/lib/supabase";
import "@/app/staff-passcode.css";

export const dynamic = "force-dynamic";

export default async function StaffSettingsPage() {
  await requireStaffSensitiveAccess("/staff/settings");

  const locale = await getStaffLocale();
  const [settings, supabaseReady] = await Promise.all([
    getPropertySettings(),
    Promise.resolve(hasStaffSupabaseConfig()),
  ]);

  return (
    <StaffShell current="settings">
      <section className="staff-main" aria-labelledby="staff-settings-title">
        <div className="staff-header">
          <div>
            <p className="section-note">{staffT(locale, "settings.note")}</p>
            <h1 id="staff-settings-title">{staffT(locale, "settings.heading")}</h1>
            <p>{staffT(locale, "settings.lede")}</p>
          </div>
          <Link className="button button--secondary" href="/staff/home">
            {staffT(locale, "settings.backRequests")}
          </Link>
        </div>

        <StaffSettingsNav current="general" />

        {!supabaseReady ? (
          <p className="form-message form-message--setup" role="status">
            {staffT(locale, "settings.needSupabase")}
          </p>
        ) : null}

        <section className="staff-settings-card" aria-labelledby="hero-image-title">
          <h2 id="hero-image-title">{staffT(locale, "settings.heroTitle")}</h2>
          <p className="staff-settings-calendar-colors__hint">
            {staffT(locale, "settings.heroHint")}
          </p>
          <StaffHeroImageField disabled={!supabaseReady} heroImageUrl={settings.heroImageUrl} />
        </section>

        <section className="staff-settings-card" aria-labelledby="property-settings-title">
          <h2 id="property-settings-title">{staffT(locale, "settings.propertyDetails")}</h2>
          <StaffPropertySettingsForm disabled={!supabaseReady} settings={settings} />
        </section>
      </section>
    </StaffShell>
  );
}
