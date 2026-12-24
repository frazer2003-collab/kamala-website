import Link from "next/link";
import { getStaffSession, staffIsAdmin } from "@/lib/staff-auth";

type StaffSettingsNavProps = {
  current: "general" | "rooms" | "tours" | "users";
};

export async function StaffSettingsNav({ current }: StaffSettingsNavProps) {
  const session = await getStaffSession();
  const showUsers = staffIsAdmin(session);

  return (
    <nav aria-label="Settings sections" className="staff-settings-nav">
      <Link
        aria-current={current === "general" ? "page" : undefined}
        href="/staff/settings"
        prefetch={false}
      >
        General
      </Link>
      <Link
        aria-current={current === "rooms" ? "page" : undefined}
        href="/staff/settings/rooms"
        prefetch={false}
      >
        Rooms
      </Link>
      <Link
        aria-current={current === "tours" ? "page" : undefined}
        href="/staff/settings/tours"
        prefetch={false}
      >
        Tours
      </Link>
      {showUsers ? (
        <Link
          aria-current={current === "users" ? "page" : undefined}
          href="/staff/settings/users"
          prefetch={false}
        >
          Users
        </Link>
      ) : null}
    </nav>
  );
}
