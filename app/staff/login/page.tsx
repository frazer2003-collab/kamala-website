import Link from "next/link";
import { StaffBusyRoot } from "@/components/staff-busy";
import { StaffLocaleProvider } from "@/components/staff-locale";
import { StaffLoginForm } from "@/components/staff-login-form";
import { hasStaffAuthConfig } from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import "@/app/staff-passcode.css";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const locale = await getStaffLocale();
  const nextPath =
    next?.startsWith("/staff") && !next.startsWith("/staff/login") ? next : "/staff/home";

  return (
    <StaffLocaleProvider locale={locale}>
      <StaffBusyRoot>
        <main className="staff-login-shell">
          <section className="staff-login-panel" aria-labelledby="staff-login-title">
            <Link className="brand brand--compact" href="/">
              <span className="brand__mark" aria-hidden="true">
                K
              </span>
              <span>
                <strong>Kamala</strong>
                <small>{staffT(locale, "nav.staff")}</small>
              </span>
            </Link>

            <h1 id="staff-login-title">{staffT(locale, "login.title")}</h1>
            <p className="staff-login-note">{staffT(locale, "login.note")}</p>

            <StaffLoginForm configured={hasStaffAuthConfig()} nextPath={nextPath} />
          </section>
        </main>
      </StaffBusyRoot>
    </StaffLocaleProvider>
  );
}
