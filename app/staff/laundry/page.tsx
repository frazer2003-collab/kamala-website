import Link from "next/link";
import { StaffDeskLaundry } from "@/components/staff-desk-laundry";
import { StaffShell } from "@/components/staff-shell";
import { listPendingDeskEditRequests } from "@/lib/desk-edit-request-data";
import { listDeskLaundry } from "@/lib/desk-ops-data";
import { requireStaffSessionDetails, staffIsAdmin } from "@/lib/staff-auth";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { staffT } from "@/lib/staff-i18n";
import "@/app/staff-desk.css";

export const dynamic = "force-dynamic";

export default async function StaffLaundryPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  const session = await requireStaffSessionDetails();
  const locale = await getStaffLocale();
  const { open } = await searchParams;
  const [records, pendingRequests] = await Promise.all([
    listDeskLaundry(),
    listPendingDeskEditRequests(),
  ]);

  return (
    <StaffShell current="laundry">
      <section className="staff-main staff-desk staff-desk--fill" aria-labelledby="desk-laundry-title">
        <header className="staff-header staff-header--compact staff-desk__header">
          <div>
            <h1 id="desk-laundry-title">{staffT(locale, "laundry.title")}</h1>
          </div>
          <Link className="button button--quiet" href="/staff/expenses?view=day">
            {staffT(locale, "laundry.expenseHint")}
          </Link>
        </header>
        <StaffDeskLaundry
          canApplyEdits={staffIsAdmin(session)}
          canCancelOwn={!staffIsAdmin(session)}
          currentSubject={session.subject}
          initialOpenId={open ?? null}
          key={open ?? "list"}
          pendingRequests={pendingRequests}
          records={records}
        />
      </section>
    </StaffShell>
  );
}
