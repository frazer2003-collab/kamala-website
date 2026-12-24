import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createStaffSupabaseClient, hasStaffSupabaseConfig } from "@/lib/supabase";
import { PUBLIC_CACHE_TAGS } from "@/lib/public-cache-tags";
import { normalizeGuestClosedBookingMonths } from "@/lib/guest-booking-months";

const LOCAL_STORE_PATH = path.join(
  process.cwd(),
  ".data",
  "guest-closed-booking-months.json",
);

async function readLocalClosedMonths() {
  try {
    const raw = await readFile(LOCAL_STORE_PATH, "utf8");
    return normalizeGuestClosedBookingMonths(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function writeLocalClosedMonths(closedMonths: string[]) {
  await mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await writeFile(
    LOCAL_STORE_PATH,
    `${JSON.stringify(closedMonths, null, 2)}\n`,
    "utf8",
  );
}

async function fetchClosedMonthsFromSupabase() {
  const supabase = createStaffSupabaseClient();
  const { data, error } = await supabase
    .from("property_settings")
    .select("guest_closed_booking_months")
    .eq("id", "default")
    .maybeSingle();

  if (error || !data) {
    return [];
  }

  return normalizeGuestClosedBookingMonths(
    (data as { guest_closed_booking_months?: unknown }).guest_closed_booking_months,
  );
}

const getClosedMonthsCached = cache(
  unstable_cache(
    async (): Promise<string[]> => {
      if (!hasStaffSupabaseConfig()) {
        return readLocalClosedMonths();
      }

      try {
        return await fetchClosedMonthsFromSupabase();
      } catch {
        return [];
      }
    },
    ["guest-closed-booking-months-v1"],
    { revalidate: 120, tags: [PUBLIC_CACHE_TAGS.propertySettings] },
  ),
);

/** Closed YYYY-MM keys. Empty means every current bookable month stays open. */
export async function getGuestClosedBookingMonths(): Promise<string[]> {
  if (!hasStaffSupabaseConfig()) {
    return readLocalClosedMonths();
  }

  return getClosedMonthsCached();
}

export async function saveGuestClosedBookingMonths(closedMonths: string[]) {
  const normalized = normalizeGuestClosedBookingMonths(closedMonths);

  if (!hasStaffSupabaseConfig()) {
    await writeLocalClosedMonths(normalized);
    return { ok: true as const, closedMonths: normalized };
  }

  const supabase = createStaffSupabaseClient();
  const { error } = await supabase
    .from("property_settings")
    .update({
      guest_closed_booking_months: normalized,
      updated_at: new Date().toISOString(),
    })
    .eq("id", "default");

  if (error) {
    return {
      ok: false as const,
      error:
        "Could not save open months. Run supabase/migrate-guest-closed-booking-months.sql, then try again.",
    };
  }

  return { ok: true as const, closedMonths: normalized };
}
