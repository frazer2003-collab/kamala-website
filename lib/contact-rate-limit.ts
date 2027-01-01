/**
 * Contact form rate limit.
 * Production posts go through the shared request limiter before mail is sent.
 */

import {
  checkNamedRateLimit,
  clientIpFromHeaders,
  REQUEST_RATE_LIMITS,
  resetRequestRateLimitForTests,
} from "@/lib/request-rate-limit";

export { clientIpFromHeaders };

export const CONTACT_RATE_LIMIT_WINDOW_MS = REQUEST_RATE_LIMITS.contact.windowMs;
export const CONTACT_RATE_LIMIT_MAX = REQUEST_RATE_LIMITS.contact.max;

export function resetContactRateLimitForTests() {
  resetRequestRateLimitForTests();
}

export function checkContactRateLimit(
  key: string,
  now = Date.now(),
): { ok: true } | { ok: false; retryAfterSec: number } {
  const ip = key.startsWith("contact:") ? key.slice("contact:".length) : key;
  return checkNamedRateLimit("contact", ip, now);
}
