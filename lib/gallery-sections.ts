import type { Room } from "@/lib/content";
import { guestRoomDisplay } from "@/lib/guest-room-copy";
import { guestCopy } from "@/lib/guest-site-copy";
import type { Locale } from "@/lib/i18n";
import {
  getPublicPropertyGalleryPhotos,
  samplePropertyGalleryPhotos,
  type PropertyGalleryPhoto,
} from "@/lib/property-gallery";
import { getPropertySettings } from "@/lib/property-settings";
import { getPublicRooms } from "@/lib/rooms";

export type GuestGallerySection = {
  id: "rooms" | "property";
  title: string;
  description: string;
  photos: PropertyGalleryPhoto[];
};

function uniqueUrls(urls: Array<string | null | undefined>) {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const url of urls) {
    if (!url || seen.has(url)) {
      continue;
    }
    seen.add(url);
    result.push(url);
  }

  return result;
}

/** Room cover + gallery shots, in room sort order. */
export function collectRoomGalleryPhotos(
  rooms: Room[],
  locale: Locale = "en",
): PropertyGalleryPhoto[] {
  const photos: PropertyGalleryPhoto[] = [];

  for (const room of rooms) {
    const urls = uniqueUrls([room.imageUrl, ...room.galleryUrls]);
    const name = guestRoomDisplay(room, locale).name;

    urls.forEach((url, index) => {
      photos.push({
        id: `room-${room.id}-${index}`,
        url,
        caption: urls.length > 1 ? `${name} · ${index + 1}` : name,
        sortOrder: photos.length,
      });
    });
  }

  return photos;
}

export async function getGuestGallerySections(
  locale: Locale = "en",
): Promise<GuestGallerySection[]> {
  const [rooms, propertyPhotos, settings] = await Promise.all([
    getPublicRooms(),
    getPublicPropertyGalleryPhotos(),
    getPropertySettings(),
  ]);

  const roomPhotos = settings.showRoomPhotosOnGallery
    ? collectRoomGalleryPhotos(rooms, locale)
    : [];
  const sections: GuestGallerySection[] = [];

  if (roomPhotos.length > 0) {
    sections.push({
      id: "rooms",
      title: guestCopy(locale, "galleryRoomsTitle"),
      description: guestCopy(locale, "galleryRoomsBody"),
      photos: roomPhotos,
    });
  }

  if (propertyPhotos.length > 0) {
    sections.push({
      id: "property",
      title: guestCopy(locale, "galleryPlaceTitle"),
      description: guestCopy(locale, "galleryPlaceBody"),
      photos: propertyPhotos,
    });
  }

  if (sections.length === 0) {
    sections.push({
      id: "property",
      title: guestCopy(locale, "galleryPlaceTitle"),
      description: guestCopy(locale, "galleryPlaceFallback"),
      photos: samplePropertyGalleryPhotos,
    });
  }

  return sections;
}
