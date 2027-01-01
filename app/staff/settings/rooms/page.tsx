import Link from "next/link";
import { StaffRoomAddForm } from "@/components/staff-room-add-form";
import { StaffRoomEditForm } from "@/components/staff-room-edit-form";
import { StaffSettingsNav } from "@/components/staff-settings-nav";
import { StaffShell } from "@/components/staff-shell";
import { MAX_ROOM_TYPES } from "@/lib/room-catalog";
import { getPropertySettings } from "@/lib/property-settings";
import { getStaffRooms } from "@/lib/rooms";
import { requireStaffSensitiveAccess } from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { hasStaffSupabaseConfig } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function StaffSettingsRoomsPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    removed?: string;
    room?: string;
  }>;
}) {
  await requireStaffSensitiveAccess("/staff/settings/rooms");

  const { error, removed } = await searchParams;
  const locale = await getStaffLocale();
  const [rooms, settings, supabaseReady] = await Promise.all([
    getStaffRooms(),
    getPropertySettings(),
    Promise.resolve(hasStaffSupabaseConfig()),
  ]);

  return (
    <StaffShell current="settings">
      <section className="staff-main staff-main--rooms" aria-labelledby="staff-rooms-title">
        <div className="staff-header">
          <div>
            <p className="section-note">{staffT(locale, "rooms.note")}</p>
            <h1 id="staff-rooms-title">{staffT(locale, "rooms.heading")}</h1>
            <p>{staffT(locale, "rooms.lede").replace("{max}", String(MAX_ROOM_TYPES))}</p>
          </div>
          <Link className="button button--secondary" href="/staff/settings">
            {staffT(locale, "settings.back")}
          </Link>
        </div>

        <StaffSettingsNav current="rooms" />

        {!supabaseReady ? (
          <p className="form-message form-message--setup" role="status">
            {staffT(locale, "rooms.needSupabase")}
          </p>
        ) : null}
        {error === "has-bookings" ? (
          <p className="form-message form-message--error" role="status">
            {staffT(locale, "rooms.hasBookings")}
          </p>
        ) : null}
        {removed === "1" ? (
          <p className="form-message form-message--success" role="status">
            {staffT(locale, "rooms.removed")}
          </p>
        ) : null}

        <div className="staff-rooms-stack">
          {rooms.map((room) => (
            <StaffRoomEditForm
              currency={settings.currency}
              disabled={!supabaseReady}
              key={room.id}
              room={room}
            />
          ))}
        </div>

        <section className="staff-settings-card staff-room-add-card">
          <StaffRoomAddForm disabled={!supabaseReady} roomCount={rooms.length} />
        </section>
      </section>
    </StaffShell>
  );
}
