import Link from "next/link";
import { StaffBusyRoot } from "@/components/staff-busy";
import { StaffLocaleProvider } from "@/components/staff-locale";
import { StaffPasscodeForm } from "@/components/staff-passcode-form";
import { StaffSessionIdleGuard } from "@/components/staff-session-idle";
import {
  hasStaffSensitiveUnlock,
  requireStaffCalendarWrite,
  staffSensitiveScopeForPath,
} from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { redirect } from "next/navigation";
import "@/app/staff-passcode.css";

export const dynamic = "force-dynamic";

function safeNextPath(next: string | undefined) {
  if (
    next?.startsWith("/staff/") &&
    !next.startsWith("/staff/login") &&
    !next.startsWith("/staff/passcode") &&
    staffSensitiveScopeForPath(next)
  ) {
    return next;
  }
  return "/staff/sold";
}

export default async function StaffPasscodePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await requireStaffCalendarWrite();

  const { next } = await searchParams;
  const locale = await getStaffLocale();
  const nextPath = safeNextPath(next);
  const scope = staffSensitiveScopeForPath(nextPath);

  if (scope && (await hasStaffSensitiveUnlock(scope))) {
    redirect(nextPath);
  }

  const areaLabel =
    scope === "settings" ? staffT(locale, "settings.title") : staffT(locale, "passcode.finance");

  return (
    <StaffLocaleProvider locale={locale}>
      <StaffBusyRoot>
        <main className="staff-login-shell">
          <section
            className="staff-login-panel"
            aria-labelledby="staff-passcode-title"
          >
            <Link className="brand brand--compact" href="/staff/home">
              <span className="brand__mark" aria-hidden="true">
                K
              </span>
              <span>
                <strong>Kamala</strong>
                <small>{staffT(locale, "nav.staff")}</small>
              </span>
            </Link>

            <h1 id="staff-passcode-title">{staffT(locale, "passcode.title")}</h1>
            <p className="staff-passcode-lead">
              {staffT(locale, "passcode.lead").replace("{area}", areaLabel)}
            </p>

            <StaffPasscodeForm nextPath={nextPath} />
          </section>
        </main>
        <StaffSessionIdleGuard />
      </StaffBusyRoot>
    </StaffLocaleProvider>
  );
}
