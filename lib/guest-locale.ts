import { cookies, headers } from "next/headers";
import { GUEST_LOCALE_COOKIE } from "@/lib/guest-locale-cookie";
import { isLocale, type Locale } from "@/lib/i18n";

export { GUEST_LOCALE_COOKIE };

export function resolveGuestLocale(
  preferred?: string | null,
  acceptLanguage?: string | null,
): Locale {
  if (isLocale(preferred ?? undefined)) {
    return preferred as Locale;
  }

  const first = acceptLanguage?.split(",")[0]?.trim().toLowerCase() ?? "";
  if (first.startsWith("th")) {
    return "th";
  }

  return "en";
}

export async function getRequestGuestLocale(preferred?: string | null): Promise<Locale> {
  const cookieStore = await cookies();
  const headerStore = await headers();
  return resolveGuestLocale(
    preferred ?? cookieStore.get(GUEST_LOCALE_COOKIE)?.value,
    headerStore.get("accept-language"),
  );
}

/** A language the guest actually picked — cookie or an explicit `lang` query. */
export async function getChosenGuestLocale(): Promise<Locale | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(GUEST_LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : null;
}

export function resolveExplicitGuestLocale(
  queryLang: string | null | undefined,
  cookieLocale: Locale | null,
): Locale | null {
  if (isLocale(queryLang ?? undefined)) {
    return queryLang as Locale;
  }

  return cookieLocale;
}

/**
 * Page locale for the guest site.
 * `explicit` is false until the guest chooses, so the language screen can show first
 * without saving English as their choice.
 */
export async function readGuestLanguage(queryLang?: string | null): Promise<{
  locale: Locale;
  explicit: boolean;
}> {
  const chosen = resolveExplicitGuestLocale(queryLang, await getChosenGuestLocale());
  if (chosen) {
    return { locale: chosen, explicit: true };
  }

  return { locale: "en", explicit: false };
}
