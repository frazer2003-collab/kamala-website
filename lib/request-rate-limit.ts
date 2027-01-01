/**
 * Request rate-limit helpers.
 * Production counts live in Supabase so every serverless instance shares the same cap.
 * The in-memory map is only a local fallback when Supabase is not configured, and for unit tests.
 */

const hits = new Map<string, number[]>();

export const REQUEST_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

export const REQUEST_RATE_LIMITS = {
  contact: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 5 },
  login: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 20 },
  passcode: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 20 },
  portal: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 20 },
  booking: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 20 },
  payment: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 40 },
  quote: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 120 },
  stayChange: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 80 },
  chatSend: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 60 },
  chatPoll: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 300 },
  availability: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 180 },
  homeSearch: { windowMs: REQUEST_RATE_LIMIT_WINDOW_MS, max: 60 },
} as const;

export type RequestRateLimitBucket = keyof typeof REQUEST_RATE_LIMITS;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSec: number };

export type SharedRateLimitStore = {
  hit: (
    key: string,
    options: { windowMs: number; max: number },
    now?: number,
  ) => Promise<RateLimitResult> | RateLimitResult;
};

function prune(timestamps: number[], now: number, windowMs: number) {
  return timestamps.filter((at) => now - at < windowMs);
}

function maybePruneMap(now: number) {
  if (hits.size < 2000) {
    return;
  }
  for (const [key, timestamps] of hits) {
    const recent = timestamps.filter(
      (at) => now - at < REQUEST_RATE_LIMIT_WINDOW_MS,
    );
    if (recent.length === 0) {
      hits.delete(key);
    } else {
      hits.set(key, recent);
    }
  }
}

export function resetRequestRateLimitForTests() {
  hits.clear();
}

export function checkRateLimit(
  key: string,
  options: { windowMs: number; max: number },
  now = Date.now(),
): RateLimitResult {
  const normalized = key.trim() || "unknown";
  maybePruneMap(now);
  const recent = prune(hits.get(normalized) ?? [], now, options.windowMs);

  if (recent.length >= options.max) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((options.windowMs - (now - oldest)) / 1000),
    );
    hits.set(normalized, recent);
    return { ok: false, retryAfterSec };
  }

  recent.push(now);
  hits.set(normalized, recent);
  return { ok: true };
}

export function checkNamedRateLimit(
  bucket: RequestRateLimitBucket,
  ip: string,
  now = Date.now(),
): RateLimitResult {
  return checkRateLimit(`${bucket}:${ip}`, REQUEST_RATE_LIMITS[bucket], now);
}

export function clientIpFromHeaders(headerList: Headers) {
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  return headerList.get("x-real-ip")?.trim() || "unknown";
}

/** Fixed-window store used to prove two instances share one counter. */
export function createMemorySharedRateLimitStore(): SharedRateLimitStore {
  const rows = new Map<string, { windowStartedAt: number; hitCount: number }>();

  return {
    hit(key, options, now = Date.now()) {
      const normalized = key.trim() || "unknown";
      const current = rows.get(normalized);
      if (!current || now - current.windowStartedAt >= options.windowMs) {
        rows.set(normalized, { windowStartedAt: now, hitCount: 1 });
        return { ok: true };
      }
      if (current.hitCount >= options.max) {
        return {
          ok: false,
          retryAfterSec: Math.max(
            1,
            Math.ceil(
              (options.windowMs - (now - current.windowStartedAt)) / 1000,
            ),
          ),
        };
      }
      current.hitCount += 1;
      return { ok: true };
    },
  };
}

export function parseSharedRateLimitRpcResult(data: unknown): RateLimitResult {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return { ok: false, retryAfterSec: 60 };
  }
  const record = row as { ok?: unknown; retry_after_sec?: unknown };
  if (record.ok === true) {
    return { ok: true };
  }
  const retry = Number(record.retry_after_sec);
  return {
    ok: false,
    retryAfterSec: Number.isFinite(retry) && retry > 0 ? Math.ceil(retry) : 60,
  };
}
