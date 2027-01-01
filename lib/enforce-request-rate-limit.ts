import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getRequestGuestLocale } from "@/lib/guest-locale";
import {
  guestRateLimitMessage,
  staffRateLimitMessage,
} from "@/lib/request-rate-limit-copy";
import { checkNamedRateLimitShared } from "@/lib/request-rate-limit-shared";
import {
  clientIpFromHeaders,
  type RateLimitResult,
  type RequestRateLimitBucket,
} from "@/lib/request-rate-limit";
import { getStaffLocale } from "@/lib/staff-locale-server";

export async function requestClientIp(headerList?: Headers) {
  const list = headerList ?? (await headers());
  return clientIpFromHeaders(list);
}

export async function enforceNamedRateLimit(
  bucket: RequestRateLimitBucket,
  headerList?: Headers,
): Promise<RateLimitResult> {
  const ip = await requestClientIp(headerList);
  return checkNamedRateLimitShared(bucket, ip);
}

export async function guestRateLimitOrNull(
  bucket: RequestRateLimitBucket,
  kind: "generic" | "contact" | "search" = "generic",
  headerList?: Headers,
): Promise<string | null> {
  const rate = await enforceNamedRateLimit(bucket, headerList);
  if (rate.ok) {
    return null;
  }
  const locale = await getRequestGuestLocale();
  return guestRateLimitMessage(locale, kind);
}

export async function staffRateLimitOrNull(
  bucket: "login" | "passcode" | "portal",
  headerList?: Headers,
): Promise<string | null> {
  const rate = await enforceNamedRateLimit(bucket, headerList);
  if (rate.ok) {
    return null;
  }
  const locale = await getStaffLocale();
  return staffRateLimitMessage(
    locale,
    bucket === "passcode" || bucket === "portal" ? "passcode" : "login",
  );
}

export async function guestRateLimitResponse(
  bucket: RequestRateLimitBucket,
  request: Request,
  kind: "generic" | "search" = "generic",
) {
  const rate = await enforceNamedRateLimit(bucket, request.headers);
  if (rate.ok) {
    return null;
  }
  const locale = await getRequestGuestLocale();
  return NextResponse.json(
    { error: guestRateLimitMessage(locale, kind) },
    {
      status: 429,
      headers: {
        "Retry-After": String(rate.retryAfterSec),
        "Cache-Control": "private, no-store",
      },
    },
  );
}
