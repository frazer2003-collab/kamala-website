import Link from "next/link";
import { StaffHeroImageField } from "@/components/staff-hero-image-field";
import { StaffPropertySettingsForm } from "@/components/staff-property-settings-form";
import { StaffSettingsNav } from "@/components/staff-settings-nav";
import { StaffShell } from "@/components/staff-shell";
import { getPropertySettings } from "@/lib/property-settings";
import { requireStaffSensitiveAccess } from "@/lib/staff-auth";
import { hasStaffSupabaseConfig } from "@/lib/supabase";
import "@/app/staff-passcode.css";

export const dynamic = "force-dynamic";

export default async function StaffSettingsPage() {
  await requireStaffSensitiveAccess("/staff/settings");

  const [settings, supabaseReady] = await Promise.all([
    getPropertySettings(),
    Promise.resolve(hasStaffSupabaseConfig()),
  ]);

  return (
    <StaffShell current="settings">
      <section className="staff-main" aria-labelledby="staff-settings-title">
        <div className="staff-header">
          <div>
            <p className="section-note">Staff settings</p>
            <h1 id="staff-settings-title">Property settings.</h1>
            <p>
              Set your guesthouse name, policies, and currency. Manage room
              types and tours from the tabs below.
            </p>
          </div>
          <Link className="button button--secondary" href="/staff/home">
            Back to requests
          </Link>
        </div>

        <StaffSettingsNav current="general" />

        {!supabaseReady ? (
          <p className="form-message form-message--setup" role="status">
            Add Supabase environment variables before managing settings here.
          </p>
        ) : null}

        <section className="staff-settings-card" aria-labelledby="hero-image-title">
          <h2 id="hero-image-title">Homepage background</h2>
          <p className="staff-settings-calendar-colors__hint">
            A wide photo of the guesthouse shown behind the date search on the home page.
          </p>
          <StaffHeroImageField disabled={!supabaseReady} heroImageUrl={settings.heroImageUrl} />
        </section>

        <section className="staff-settings-card" aria-labelledby="property-settings-title">
          <h2 id="property-settings-title">Property details</h2>
          <StaffPropertySettingsForm disabled={!supabaseReady} settings={settings} />
        </section>
      </section>
    </StaffShell>
  );
}
