import {
  checkRateLimit,
  parseSharedRateLimitRpcResult,
  REQUEST_RATE_LIMITS,
  type RateLimitResult,
  type RequestRateLimitBucket,
  type SharedRateLimitStore,
} from "@/lib/request-rate-limit";
import {
  createStaffSupabaseClient,
  hasStaffSupabaseConfig,
} from "@/lib/supabase";

let testStore: SharedRateLimitStore | null = null;

export function setSharedRateLimitStoreForTests(
  store: SharedRateLimitStore | null,
) {
  testStore = store;
}

function hasLiveSharedRateLimitStore() {
  if (!hasStaffSupabaseConfig()) {
    return false;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return (
    url.startsWith("https://") &&
    !url.includes("your-project-ref") &&
    key.length > 0 &&
    !key.startsWith("your-")
  );
}

async function checkSupabaseRateLimit(
  key: string,
  options: { windowMs: number; max: number },
): Promise<RateLimitResult> {
  try {
    const supabase = createStaffSupabaseClient();
    const { data, error } = await supabase.rpc("check_request_rate_limit", {
      p_key: key,
      p_window_ms: options.windowMs,
      p_max: options.max,
    });
    if (error) {
      console.error("Shared request rate limit failed", error.message);
      return { ok: false, retryAfterSec: 60 };
    }
    return parseSharedRateLimitRpcResult(data);
  } catch (error) {
    console.error("Shared request rate limit failed", error);
    return { ok: false, retryAfterSec: 60 };
  }
}

export async function checkNamedRateLimitShared(
  bucket: RequestRateLimitBucket,
  ip: string,
): Promise<RateLimitResult> {
  const key = `${bucket}:${ip.trim() || "unknown"}`;
  const options = REQUEST_RATE_LIMITS[bucket];

  if (testStore) {
    return testStore.hit(key, options);
  }

  if (hasLiveSharedRateLimitStore()) {
    return checkSupabaseRateLimit(key, options);
  }

  return checkRateLimit(key, options);
}
