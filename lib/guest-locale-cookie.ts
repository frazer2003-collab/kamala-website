import type { Locale } from "@/lib/i18n";

export const GUEST_LOCALE_COOKIE = "kamala_locale";

export function writeGuestLocaleCookie(locale: Locale) {
  document.cookie = `${GUEST_LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

function searchParamsFrom(search: string) {
  return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
}

/** Home stays on `/` until the guest previews stay dates. */
export function homeHrefKeepsCleanRoot(path: string, search: string) {
  if (path !== "/") {
    return false;
  }
  const params = searchParamsFrom(search);
  return !params.get("arrival") && !params.get("departure");
}

/** Keep the current query and set the guest language. */
export function languageChoiceHref(path: string, search: string, locale: Locale) {
  if (homeHrefKeepsCleanRoot(path, search)) {
    return "/";
  }

  const params = searchParamsFrom(search);
  params.set("lang", locale);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
