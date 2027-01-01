import Link from "next/link";
import { OptimizedImage } from "@/components/optimized-image";
import { StaffGalleryRoomPhotosToggle } from "@/components/staff-gallery-room-photos-toggle";
import { StaffPropertyGalleryManager } from "@/components/staff-property-gallery-manager";
import { StaffShell } from "@/components/staff-shell";
import { collectRoomGalleryPhotos } from "@/lib/gallery-sections";
import { getStaffPropertyGalleryPhotos } from "@/lib/property-gallery";
import { getPropertySettings } from "@/lib/property-settings";
import { getStaffRooms } from "@/lib/rooms";
import { requireStaffCalendarWrite } from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import { hasStaffSupabaseConfig } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function StaffGalleryPage() {
  await requireStaffCalendarWrite();

  const locale = await getStaffLocale();
  const [photos, rooms, settings, supabaseReady] = await Promise.all([
    getStaffPropertyGalleryPhotos(),
    getStaffRooms(),
    getPropertySettings(),
    Promise.resolve(hasStaffSupabaseConfig()),
  ]);
  const roomPhotos = collectRoomGalleryPhotos(rooms, locale);
  const showRoomPhotos = settings.showRoomPhotosOnGallery;

  return (
    <StaffShell current="gallery">
      <section className="staff-main staff-main--gallery" aria-labelledby="staff-gallery-title">
        <div className="staff-header staff-header--compact">
          <div>
            <h1 id="staff-gallery-title">{staffT(locale, "gallery.title")}</h1>
            <p>
              {showRoomPhotos
                ? staffT(locale, "gallery.ledeRooms")
                : staffT(locale, "gallery.ledePlace")}
              <Link href="/gallery">{staffT(locale, "gallery.page")}</Link>.
            </p>
          </div>
          <Link className="button button--secondary" href="/gallery">
            {staffT(locale, "gallery.view")}
          </Link>
        </div>

        {!supabaseReady ? (
          <p className="form-message form-message--setup" role="status">
            {staffT(locale, "gallery.needSupabase")}
          </p>
        ) : null}

        <section className="staff-settings-card" aria-labelledby="gallery-rooms-title">
          <h2 id="gallery-rooms-title">{staffT(locale, "gallery.rooms")}</h2>
          <p className="staff-gallery-manager__hint">
            {staffT(locale, "gallery.roomsHint")}
            <Link href="/staff/settings/rooms">{staffT(locale, "gallery.settingsRooms")}</Link>
            {staffT(locale, "gallery.roomsHintEnd")}
          </p>
          <StaffGalleryRoomPhotosToggle
            disabled={!supabaseReady}
            showRoomPhotosOnGallery={showRoomPhotos}
          />
          {showRoomPhotos ? (
            roomPhotos.length > 0 ? (
              <ul
                className="staff-gallery-manager__preview-grid"
                aria-label={staffT(locale, "gallery.roomPhotosAria")}
              >
                {roomPhotos.slice(0, 8).map((photo, index) => (
                  <li key={photo.id}>
                    <div className="staff-gallery-manager__thumb">
                      <OptimizedImage
                        alt={photo.caption ?? staffT(locale, "gallery.rooms")}
                        className="staff-gallery-manager__thumb-image"
                        fill
                        loading={index < 4 ? "eager" : "lazy"}
                        quality={70}
                        sizes="(max-width: 720px) 30vw, 7.5rem"
                        src={photo.url}
                      />
                    </div>
                    {photo.caption ? (
                      <span className="staff-gallery-manager__caption">{photo.caption}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="staff-gallery-manager__hint">{staffT(locale, "gallery.noRoomPhotos")}</p>
            )
          ) : (
            <p className="staff-gallery-manager__hint">{staffT(locale, "gallery.roomsHidden")}</p>
          )}
          {showRoomPhotos && roomPhotos.length > 8 ? (
            <p className="staff-gallery-manager__hint">
              {staffT(locale, "gallery.moreOnGuest").replace(
                "{count}",
                String(roomPhotos.length - 8),
              )}
            </p>
          ) : null}
        </section>

        <section className="staff-settings-card" aria-labelledby="gallery-property-title">
          <h2 id="gallery-property-title">{staffT(locale, "gallery.around")}</h2>
          <p className="staff-gallery-manager__hint">
            {staffT(locale, "gallery.aroundHint")}
            {showRoomPhotos ? staffT(locale, "gallery.afterRooms") : ""}.
          </p>
          <StaffPropertyGalleryManager
            disabled={!supabaseReady}
            initialPhotos={photos}
            roomsShowFirst={showRoomPhotos}
          />
        </section>
      </section>
    </StaffShell>
  );
}
