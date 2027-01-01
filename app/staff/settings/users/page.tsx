import Link from "next/link";
import { removeStaffUser } from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";
import { StaffSettingsNav } from "@/components/staff-settings-nav";
import { StaffShell } from "@/components/staff-shell";
import { StaffUserAddForm } from "@/components/staff-user-add-form";
import { StaffUserEditForm } from "@/components/staff-user-edit-form";
import { StaffUserNotifyForm } from "@/components/staff-user-notify-form";
import { requireStaffAdmin } from "@/lib/staff-auth";
import { getStaffNotificationEmails } from "@/lib/staff-notification-emails";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import type { StaffRole } from "@/lib/staff-roles";
import { hasStaffUsersConfig } from "@/lib/staff-users-local-mock";
import "@/app/staff-passcode.css";

export const dynamic = "force-dynamic";

function formatAddedAt(value: string, locale: "en" | "th") {
  return new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function roleLabel(role: StaffRole, locale: "en" | "th") {
  if (role === "admin") return staffT(locale, "users.admin");
  if (role === "desk") return staffT(locale, "users.desk");
  return staffT(locale, "users.housekeeping");
}

export default async function StaffSettingsUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireStaffAdmin("/staff/settings/users");

  const { saved, error } = await searchParams;
  const locale = await getStaffLocale();
  const [users, usersReady] = await Promise.all([
    getStaffNotificationEmails(),
    Promise.resolve(hasStaffUsersConfig()),
  ]);
  const fallbackEmail = process.env.STAFF_NOTIFICATION_EMAIL?.trim();

  return (
    <StaffShell current="settings">
      <section className="staff-main" aria-labelledby="staff-users-title">
        <div className="staff-header">
          <div>
            <p className="section-note">{staffT(locale, "users.note")}</p>
            <h1 id="staff-users-title">{staffT(locale, "users.heading")}</h1>
            <p>{staffT(locale, "users.lede")}</p>
          </div>
          <Link className="button button--secondary" href="/staff/settings">
            {staffT(locale, "settings.back")}
          </Link>
        </div>

        <StaffSettingsNav current="users" />

        {!usersReady ? (
          <p className="form-message form-message--setup" role="status">
            {staffT(locale, "users.needSupabase")}
          </p>
        ) : null}
        {saved === "notifications" ? (
          <p className="form-message form-message--success" role="status">
            {staffT(locale, "users.notifyUpdated")}
          </p>
        ) : null}
        {error === "notifications" ? (
          <p className="form-message form-message--error" role="alert">
            {staffT(locale, "users.notifyFailed")}{" "}
            <code>supabase/migrate-staff-user-roles.sql</code>
          </p>
        ) : null}

        <div className="staff-settings-grid">
          <section className="staff-settings-card" aria-labelledby="add-user-title">
            <h2 id="add-user-title">{staffT(locale, "users.add")}</h2>
            <p className="staff-settings-calendar-colors__hint">{staffT(locale, "users.addHint")}</p>
            <StaffUserAddForm disabled={!usersReady} />
          </section>

          <section className="staff-settings-card" aria-labelledby="user-list-title">
            <div className="booking-list__header">
              <h2 id="user-list-title">{staffT(locale, "users.current")}</h2>
              <span>{staffT(locale, "users.savedCount").replace("{count}", String(users.length))}</span>
            </div>

            {users.length > 0 ? (
              <ul className="staff-email-list">
                {users.map((entry) => (
                  <li className="staff-email-list__item" key={entry.id}>
                    <div>
                      <strong>{entry.email}</strong>
                      {entry.label ? <span>{entry.label}</span> : null}
                      <small>
                        {roleLabel(entry.role, locale)}
                        {" · "}
                        {staffT(locale, "users.added").replace(
                          "{date}",
                          formatAddedAt(entry.created_at, locale),
                        )}
                        {entry.hasPassword
                          ? ` · ${staffT(locale, "users.passwordSet")}`
                          : ` · ${staffT(locale, "users.sharedPassword")}`}
                      </small>
                      <StaffUserNotifyForm
                        disabled={!usersReady}
                        email={entry.email}
                        emailId={entry.id}
                        emailNotifications={entry.emailNotifications}
                      />
                    </div>
                    <div className="staff-email-list__actions">
                      <StaffUserEditForm
                        disabled={!usersReady}
                        email={entry.email}
                        emailId={entry.id}
                        emailNotifications={entry.emailNotifications}
                        label={entry.label}
                        role={entry.role}
                      />
                      <form action={removeStaffUser}>
                        <StaffFormBusyBridge />
                        <input name="email-id" type="hidden" value={entry.id} />
                        <button className="button button--quiet" type="submit">
                          {staffT(locale, "common.remove")}
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="staff-empty-state staff-empty-state--compact">
                <h3>{staffT(locale, "users.empty")}</h3>
                <p>
                  {fallbackEmail
                    ? staffT(locale, "users.emptyFallback").replace("{email}", fallbackEmail)
                    : staffT(locale, "users.emptyNeedEmail")}
                </p>
              </div>
            )}
          </section>
        </div>
      </section>
    </StaffShell>
  );
}
