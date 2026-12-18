import type { Locale } from "@/lib/i18n";

export const GUEST_LOCALE_COOKIE = "kamala_locale";

export function writeGuestLocaleCookie(locale: Locale) {
  document.cookie = `${GUEST_LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

/** Keep the current query and set the guest language. */
export function languageChoiceHref(path: string, search: string, locale: Locale) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  params.set("lang", locale);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
