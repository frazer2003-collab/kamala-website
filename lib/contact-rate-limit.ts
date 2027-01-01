/**
 * Best-effort in-memory rate limit for contact form posts.
 * Uses the shared request limiter so contact stays on the same helper.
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
