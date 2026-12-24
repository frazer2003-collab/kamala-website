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
import { formatStaffRole } from "@/lib/staff-roles";
import { hasStaffUsersConfig } from "@/lib/staff-users-local-mock";
import "@/app/staff-passcode.css";

export const dynamic = "force-dynamic";

function formatAddedAt(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export default async function StaffSettingsUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireStaffAdmin("/staff/settings/users");

  const { saved, error } = await searchParams;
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
            <p className="section-note">Settings · Users</p>
            <h1 id="staff-users-title">Staff users.</h1>
            <p>
              Add each person who signs in, set their role, and tick Email
              notifications for anyone who should get booking alerts.
            </p>
          </div>
          <Link className="button button--secondary" href="/staff/settings">
            Back to settings
          </Link>
        </div>

        <StaffSettingsNav current="users" />

        {!usersReady ? (
          <p className="form-message form-message--setup" role="status">
            Add Supabase environment variables before managing users here.
          </p>
        ) : null}
        {saved === "notifications" ? (
          <p className="form-message form-message--success" role="status">
            Email notifications updated.
          </p>
        ) : null}
        {error === "notifications" ? (
          <p className="form-message form-message--error" role="alert">
            Could not update email notifications. Run{" "}
            <code>supabase/migrate-staff-user-roles.sql</code> in Supabase if you
            have not already.
          </p>
        ) : null}

        <div className="staff-settings-grid">
          <section className="staff-settings-card" aria-labelledby="add-user-title">
            <h2 id="add-user-title">Add user</h2>
            <p className="staff-settings-calendar-colors__hint">
              Admin can manage users. Desk can run the calendar and desk work.
              Housekeeping can view the calendar. Emails go only to users with
              the notifications box ticked.
            </p>
            <StaffUserAddForm disabled={!usersReady} />
          </section>

          <section className="staff-settings-card" aria-labelledby="user-list-title">
            <div className="booking-list__header">
              <h2 id="user-list-title">Current users</h2>
              <span>{users.length} saved</span>
            </div>

            {users.length > 0 ? (
              <ul className="staff-email-list">
                {users.map((entry) => (
                  <li className="staff-email-list__item" key={entry.id}>
                    <div>
                      <strong>{entry.email}</strong>
                      {entry.label ? <span>{entry.label}</span> : null}
                      <small>
                        {formatStaffRole(entry.role)}
                        {" · "}
                        Added {formatAddedAt(entry.created_at)}
                        {entry.hasPassword
                          ? " · Password set"
                          : " · Uses shared password until set"}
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
                          Remove
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="staff-empty-state staff-empty-state--compact">
                <h3>No saved users yet.</h3>
                <p>
                  {fallbackEmail
                    ? `Booking alerts still go to ${fallbackEmail} from your environment until you add users here.`
                    : "Add at least one user, or set STAFF_NOTIFICATION_EMAIL in your environment."}
                </p>
              </div>
            )}
          </section>
        </div>
      </section>
    </StaffShell>
  );
}
