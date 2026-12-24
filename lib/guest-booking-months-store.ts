import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createStaffSupabaseClient, hasStaffSupabaseConfig } from "@/lib/supabase";
import { PUBLIC_CACHE_TAGS } from "@/lib/public-cache-tags";
import { getPropertyTodayIso } from "@/lib/calendar";
import {
  normalizeGuestBookingMonths,
  resolveGuestOpenBookingMonths,
} from "@/lib/guest-booking-months";

const LOCAL_STORE_PATH = path.join(
  process.cwd(),
  ".data",
  "guest-open-booking-months.json",
);
const LEGACY_LOCAL_CLOSED_PATH = path.join(
  process.cwd(),
  ".data",
  "guest-closed-booking-months.json",
);

type LocalOpenMonthStore = {
  ready?: boolean;
  openMonths?: unknown;
  closedMonths?: unknown;
};

async function readJsonFile(filePath: string) {
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as unknown;
  } catch {
    return null;
  }
}

async function readLocalOpenMonths() {
  const todayIso = getPropertyTodayIso();
  const current = await readJsonFile(LOCAL_STORE_PATH);

  if (current && typeof current === "object" && !Array.isArray(current)) {
    const store = current as LocalOpenMonthStore;
    return resolveGuestOpenBookingMonths({
      todayIso,
      storedOpenMonths: store.openMonths,
      storedClosedMonths: store.closedMonths,
      ready: store.ready === true,
    });
  }

  if (Array.isArray(current)) {
    return resolveGuestOpenBookingMonths({
      todayIso,
      storedOpenMonths: current,
      storedClosedMonths: [],
      ready: true,
    });
  }

  const legacyClosed = await readJsonFile(LEGACY_LOCAL_CLOSED_PATH);
  return resolveGuestOpenBookingMonths({
    todayIso,
    storedOpenMonths: [],
    storedClosedMonths: legacyClosed,
    ready: false,
  });
}

async function writeLocalOpenMonths(openMonths: string[]) {
  await mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await writeFile(
    LOCAL_STORE_PATH,
    `${JSON.stringify({ ready: true, openMonths }, null, 2)}\n`,
    "utf8",
  );
}

async function fetchOpenMonthsFromSupabase() {
  const todayIso = getPropertyTodayIso();
  const supabase = createStaffSupabaseClient();
  const withOpen = await supabase
    .from("property_settings")
    .select(
      "guest_closed_booking_months, guest_open_booking_months, guest_booking_open_months_ready",
    )
    .eq("id", "default")
    .maybeSingle();

  if (!withOpen.error && withOpen.data) {
    const row = withOpen.data as {
      guest_closed_booking_months?: unknown;
      guest_open_booking_months?: unknown;
      guest_booking_open_months_ready?: unknown;
    };
    return resolveGuestOpenBookingMonths({
      todayIso,
      storedOpenMonths: row.guest_open_booking_months,
      storedClosedMonths: row.guest_closed_booking_months,
      ready: row.guest_booking_open_months_ready === true,
    });
  }

  const closedOnly = await supabase
    .from("property_settings")
    .select("guest_closed_booking_months")
    .eq("id", "default")
    .maybeSingle();

  if (closedOnly.error || !closedOnly.data) {
    return resolveGuestOpenBookingMonths({
      todayIso,
      storedOpenMonths: [],
      storedClosedMonths: [],
      ready: false,
    });
  }

  return resolveGuestOpenBookingMonths({
    todayIso,
    storedOpenMonths: [],
    storedClosedMonths: (closedOnly.data as { guest_closed_booking_months?: unknown })
      .guest_closed_booking_months,
    ready: false,
  });
}

const getOpenMonthsCached = cache(
  unstable_cache(
    async (): Promise<string[]> => {
      if (!hasStaffSupabaseConfig()) {
        return readLocalOpenMonths();
      }

      try {
        return await fetchOpenMonthsFromSupabase();
      } catch {
        return resolveGuestOpenBookingMonths({
          todayIso: getPropertyTodayIso(),
          storedOpenMonths: [],
          storedClosedMonths: [],
          ready: false,
        });
      }
    },
    ["guest-open-booking-months-v1"],
    { revalidate: 120, tags: [PUBLIC_CACHE_TAGS.propertySettings] },
  ),
);

/** Open YYYY-MM keys. Months missing from this list stay closed. */
export async function getGuestOpenBookingMonths(): Promise<string[]> {
  if (!hasStaffSupabaseConfig()) {
    return readLocalOpenMonths();
  }

  return getOpenMonthsCached();
}

export async function saveGuestOpenBookingMonths(openMonths: string[]) {
  const normalized = normalizeGuestBookingMonths(openMonths);

  if (!hasStaffSupabaseConfig()) {
    await writeLocalOpenMonths(normalized);
    return { ok: true as const, openMonths: normalized };
  }

  const supabase = createStaffSupabaseClient();
  const { error } = await supabase
    .from("property_settings")
    .update({
      guest_open_booking_months: normalized,
      guest_booking_open_months_ready: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", "default");

  if (error) {
    return {
      ok: false as const,
      error:
        "Could not save open months. Run supabase/migrate-guest-open-booking-months.sql, then try again.",
    };
  }

  return { ok: true as const, openMonths: normalized };
}
