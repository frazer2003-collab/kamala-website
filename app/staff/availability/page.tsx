import Link from "next/link";
import { StaffAvailabilityMonths } from "@/components/staff-availability-months";
import { StaffShell } from "@/components/staff-shell";
import { getPropertyTodayIso } from "@/lib/calendar";
import { getGuestOpenBookingMonths } from "@/lib/guest-booking-months-store";
import { listOpenGuestBookingMonths } from "@/lib/guest-booking-months";
import {
  requireStaffSessionDetails,
  staffCanWriteCalendar,
} from "@/lib/staff-auth";
import { hasStaffSupabaseConfig } from "@/lib/supabase";
import "@/app/staff-availability.css";

export const dynamic = "force-dynamic";

export default async function StaffAvailabilityPage() {
  const session = await requireStaffSessionDetails();
  const todayIso = getPropertyTodayIso();
  const openMonths = await getGuestOpenBookingMonths();
  const openCount = listOpenGuestBookingMonths(todayIso, openMonths).length;
  const canWrite = staffCanWriteCalendar(session);
  const supabaseReady = hasStaffSupabaseConfig();

  return (
    <StaffShell current="availability">
      <section className="staff-main" aria-labelledby="staff-availability-title">
        <div className="staff-header staff-header--compact">
          <div>
            <h1 id="staff-availability-title">Availability</h1>
            <p>
              Choose which months guests can open on the home date search.
              Months start closed. You can manage this year through four years
              ahead.{" "}
              {openCount === 1
                ? "1 month is open now."
                : `${openCount} months are open now.`}
            </p>
          </div>
          <Link className="button button--secondary" href="/">
            View guest home
          </Link>
        </div>

        {!supabaseReady ? (
          <p className="form-message form-message--setup" role="status">
            Supabase is not configured. Month choices are saved on this machine
            until the database is connected.
          </p>
        ) : null}

        {!canWrite ? (
          <p className="form-message" role="status">
            You can view open months. Calendar write access is needed to change
            them.
          </p>
        ) : null}

        <StaffAvailabilityMonths
          canWrite={canWrite}
          openMonths={openMonths}
          todayIso={todayIso}
        />
      </section>
    </StaffShell>
  );
}
