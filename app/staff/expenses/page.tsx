import { StaffDeskExpenses } from "@/components/staff-desk-expenses";
import { StaffDeskRangeBand } from "@/components/staff-desk-range-band";
import { StaffShell } from "@/components/staff-shell";
import { listPendingDeskEditRequests } from "@/lib/desk-edit-request-data";
import { listDeskExpensesInRange } from "@/lib/desk-ops-data";
import { deskListReturnTo, parseDeskListRange } from "@/lib/desk-range";
import { requireStaffSessionDetails, staffIsAdmin } from "@/lib/staff-auth";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { staffT } from "@/lib/staff-i18n";
import { hasDeskRecordsConfig } from "@/lib/desk-local-mock";
import "@/app/staff-desk.css";

export const dynamic = "force-dynamic";

export default async function StaffExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string;
    from?: string;
    to?: string;
    view?: string;
  }>;
}) {
  const session = await requireStaffSessionDetails();
  const locale = await getStaffLocale();
  const params = await searchParams;
  const { fromIso, toIso, monthKey, todayIso } = parseDeskListRange(params);
  const returnTo = deskListReturnTo("/staff/expenses", fromIso, toIso, monthKey);
  const expenseRange = hasDeskRecordsConfig()
    ? await listDeskExpensesInRange(fromIso, toIso)
    : { expenses: [], truncated: false, totalSatang: 0, count: 0 };
  const pendingRequests = hasDeskRecordsConfig()
    ? await listPendingDeskEditRequests()
    : [];
  const { expenses, truncated, totalSatang } = expenseRange;

  return (
    <StaffShell current="expenses">
      <section className="staff-main staff-desk staff-desk--fill" aria-labelledby="desk-expenses-title">
        <header className="staff-header staff-header--compact staff-desk__header">
          <div>
            <h1 id="desk-expenses-title">{staffT(locale, "expenses.title")}</h1>
          </div>
        </header>

        <StaffDeskRangeBand
          fromIso={fromIso}
          locale={locale}
          monthKey={monthKey}
          pathname="/staff/expenses"
          toIso={toIso}
          todayIso={todayIso}
        />

        {!hasDeskRecordsConfig() ? (
          <p className="form-message form-message--setup" role="status">
            Desk data is not connected yet. Finish Supabase setup, then reload.
          </p>
        ) : (
          <StaffDeskExpenses
            canApplyEdits={staffIsAdmin(session)}
            canCancelOwn={!staffIsAdmin(session)}
            currentSubject={session.subject}
            expenses={expenses}
            fromIso={fromIso}
            pendingRequests={pendingRequests}
            returnTo={returnTo}
            toIso={toIso}
            todayIso={todayIso}
            totalSatang={totalSatang}
            truncated={truncated}
          />
        )}
      </section>
    </StaffShell>
  );
}
