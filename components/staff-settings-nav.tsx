import Link from "next/link";
import { getStaffSession, staffIsAdmin } from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";

type StaffSettingsNavProps = {
  current: "general" | "rooms" | "tours" | "users";
};

export async function StaffSettingsNav({ current }: StaffSettingsNavProps) {
  const session = await getStaffSession();
  const locale = await getStaffLocale();
  const showUsers = staffIsAdmin(session);

  return (
    <nav aria-label={staffT(locale, "settings.navLabel")} className="staff-settings-nav">
      <Link
        aria-current={current === "general" ? "page" : undefined}
        href="/staff/settings"
        prefetch={false}
      >
        {staffT(locale, "settings.general")}
      </Link>
      <Link
        aria-current={current === "rooms" ? "page" : undefined}
        href="/staff/settings/rooms"
        prefetch={false}
      >
        {staffT(locale, "settings.rooms")}
      </Link>
      <Link
        aria-current={current === "tours" ? "page" : undefined}
        href="/staff/settings/tours"
        prefetch={false}
      >
        {staffT(locale, "settings.tours")}
      </Link>
      {showUsers ? (
        <Link
          aria-current={current === "users" ? "page" : undefined}
          href="/staff/settings/users"
          prefetch={false}
        >
          {staffT(locale, "settings.users")}
        </Link>
      ) : null}
    </nav>
  );
}
