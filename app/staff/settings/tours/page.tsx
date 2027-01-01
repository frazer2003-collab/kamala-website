import Link from "next/link";
import { StaffSettingsNav } from "@/components/staff-settings-nav";
import { StaffShell } from "@/components/staff-shell";
import { StaffTourAddForm } from "@/components/staff-tour-add-form";
import { StaffTourEditForm } from "@/components/staff-tour-edit-form";
import { requireStaffSensitiveAccess } from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { hasStaffSupabaseConfig } from "@/lib/supabase";
import { getStaffTours } from "@/lib/tours";

export const dynamic = "force-dynamic";

export default async function StaffSettingsToursPage({
  searchParams,
}: {
  searchParams: Promise<{ removed?: string }>;
}) {
  await requireStaffSensitiveAccess("/staff/settings/tours");

  const { removed } = await searchParams;
  const locale = await getStaffLocale();
  const [tours, supabaseReady] = await Promise.all([
    getStaffTours(),
    Promise.resolve(hasStaffSupabaseConfig()),
  ]);

  return (
    <StaffShell current="settings">
      <section className="staff-main staff-main--tours" aria-labelledby="staff-tours-title">
        <div className="staff-header">
          <div>
            <p className="section-note">{staffT(locale, "tours.note")}</p>
            <h1 id="staff-tours-title">{staffT(locale, "tours.heading")}</h1>
            <p>{staffT(locale, "tours.lede")}</p>
          </div>
          <Link className="button button--secondary" href="/tours">
            {staffT(locale, "tours.view")}
          </Link>
        </div>

        <StaffSettingsNav current="tours" />

        {!supabaseReady ? (
          <p className="form-message form-message--setup" role="status">
            {staffT(locale, "tours.needSupabase")}
          </p>
        ) : null}
        {removed === "1" ? (
          <p className="form-message form-message--success" role="status">
            {staffT(locale, "tours.removed")}
          </p>
        ) : null}

        <div className="staff-tours-stack">
          {tours.map((tour) => (
            <StaffTourEditForm disabled={!supabaseReady} key={tour.id} tour={tour} />
          ))}
        </div>

        <section className="staff-settings-card staff-tour-add-card">
          <StaffTourAddForm disabled={!supabaseReady} tourCount={tours.length} />
        </section>
      </section>
    </StaffShell>
  );
}
