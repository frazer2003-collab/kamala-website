import { StaffHomeBoard } from "@/components/staff-home-board";
import { StaffHomeEditRequests } from "@/components/staff-home-edit-requests";
import { StaffShell } from "@/components/staff-shell";
import { listStaffMessageThreads } from "@/lib/booking-chat";
import {
  getConfirmedBookingsOverlappingRange,
  getStaffBookingRequests,
} from "@/lib/booking-requests";
import { getPropertyTodayIso } from "@/lib/calendar";
import { listPendingDeskEditRequests } from "@/lib/desk-edit-request-data";
import { listDeskTourSalesInRange } from "@/lib/desk-ops-data";
import { getPropertySettings } from "@/lib/property-settings";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { staffT } from "@/lib/staff-i18n";
import {
  requireStaffSessionDetails,
  staffCanWriteCalendar,
  staffIsAdmin,
} from "@/lib/staff-auth";
import {
  homeBankHolds,
  homeDeepCleanDue,
  homeNeedsReply,
  homeTodayMoves,
  homeTourPickups,
} from "@/lib/staff-home-board";
import {
  formatStaffPatchDate,
  getLatestStaffPatchNote,
} from "@/lib/staff-patch-notes";
import Link from "next/link";
import "@/app/staff-ops.css";
import "@/app/staff-desk.css";

export const dynamic = "force-dynamic";

function addDaysIso(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default async function StaffHomePage() {
  const session = await requireStaffSessionDetails();
  const locale = await getStaffLocale();
  const canManage = staffCanWriteCalendar(session);
  const todayIso = getPropertyTodayIso();
  const tourFrom = addDaysIso(todayIso, -1);
  const tourTo = addDaysIso(todayIso, 2);

  const cleanFrom = addDaysIso(todayIso, -30);
  const cleanTo = addDaysIso(todayIso, 1);

  const [
    settings,
    staffBookings,
    staysResult,
    cleanStays,
    tourSales,
    threads,
    latestPatch,
    editRequests,
  ] = await Promise.all([
    getPropertySettings(),
    getStaffBookingRequests(),
    getConfirmedBookingsOverlappingRange(todayIso, todayIso),
    getConfirmedBookingsOverlappingRange(cleanFrom, cleanTo),
    listDeskTourSalesInRange(tourFrom, tourTo),
    listStaffMessageThreads(60),
    Promise.resolve(getLatestStaffPatchNote()),
    listPendingDeskEditRequests(),
  ]);

  const bankHolds = homeBankHolds(staffBookings.bookings);
  const { arriving, departing } = homeTodayMoves(staysResult.bookings, todayIso);
  const tours = homeTourPickups(tourSales.sales);
  const cleanDue = homeDeepCleanDue(cleanStays.bookings, todayIso);
  const messages = homeNeedsReply(threads);

  return (
    <StaffShell current="home">
      <section className="staff-main staff-home" aria-labelledby="staff-home-title">
        <header className="staff-header staff-header--compact">
          <div>
            <h1 id="staff-home-title">{staffT(locale, "home.title")}</h1>
            <p>{staffT(locale, "home.lede")}</p>
          </div>
        </header>

        <StaffHomeEditRequests
          canDecide={staffIsAdmin(session)}
          currentSubject={session.subject}
          requests={editRequests}
        />

        <StaffHomeBoard
          arriving={arriving}
          bankHolds={bankHolds}
          canManage={canManage}
          cleanDue={cleanDue}
          currency={settings.currency}
          departing={departing}
          messages={messages}
          tours={tours}
        />

        {latestPatch ? (
          <Link
            className="staff-home-patch"
            href="/staff/home/patch-notes"
            prefetch={false}
          >
            <span className="staff-home-patch__eyebrow">{staffT(locale, "home.whatsNew")}</span>
            <strong data-staff-no-translate="">{latestPatch.title}</strong>
            <span className="staff-home-patch__meta">
              {formatStaffPatchDate(latestPatch.date, locale)} ·{" "}
              <span data-staff-no-translate="">{latestPatch.summary}</span>
            </span>
          </Link>
        ) : null}
      </section>
    </StaffShell>
  );
}
