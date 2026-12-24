export type DiscountCode = {
  id: string;
  code: string;
  percentOff: number;
  roomId: string | null;
  validUntil: string | null;
  maxUses: number | null;
  usesCount: number;
  label: string | null;
  active: boolean;
  createdAt: string;
};

export type DiscountCodeValidationReason =
  | "not_found"
  | "inactive"
  | "expired"
  | "exhausted"
  | "wrong_room";

export type DiscountCodeValidationResult =
  | { ok: true; code: DiscountCode }
  | { ok: false; reason: DiscountCodeValidationReason };

export type DiscountCodeTiming = "live" | "expired" | "exhausted" | "disabled";

export type DiscountCodeRow = {
  id: string;
  code: string;
  percent_off: number;
  room_id: string | null;
  valid_until: string | null;
  max_uses: number | null;
  uses_count: number;
  label: string | null;
  active: boolean;
  created_at: string;
};

export function normalizeDiscountCodeInput(input: string) {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

export function isDiscountCodeFormatValid(normalized: string) {
  return /^[A-Z0-9]{3,20}$/.test(normalized);
}

export function isDiscountCodeExpired(
  validUntil: string | null,
  todayIso: string,
) {
  return Boolean(validUntil && validUntil < todayIso);
}

export function discountCodeTiming(
  code: {
    active: boolean;
    validUntil: string | null;
    maxUses: number | null;
    usesCount: number;
  },
  today: string,
): DiscountCodeTiming {
  if (isDiscountCodeExpired(code.validUntil, today)) {
    return "expired";
  }
  if (!code.active) {
    return "disabled";
  }
  if (code.maxUses !== null && code.usesCount >= code.maxUses) {
    return "exhausted";
  }
  return "live";
}

export function partitionStaffDiscountCodes(
  codes: DiscountCode[],
  today: string,
) {
  const live: DiscountCode[] = [];
  const inactive: DiscountCode[] = [];
  const expiredIds: string[] = [];

  for (const code of codes) {
    const timing = discountCodeTiming(code, today);
    if (timing === "expired") {
      expiredIds.push(code.id);
      continue;
    }
    if (timing === "live") {
      live.push(code);
      continue;
    }
    inactive.push(code);
  }

  live.sort((left, right) => compareLiveDiscountCodes(left, right));
  inactive.sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  return { live, inactive, expiredIds };
}

function compareLiveDiscountCodes(left: DiscountCode, right: DiscountCode) {
  if (left.validUntil && right.validUntil) {
    const byExpiry = left.validUntil.localeCompare(right.validUntil);
    if (byExpiry !== 0) {
      return byExpiry;
    }
  } else if (left.validUntil) {
    return -1;
  } else if (right.validUntil) {
    return 1;
  }

  return right.createdAt.localeCompare(left.createdAt);
}

export function formatDiscountCodeUses(code: {
  maxUses: number | null;
  usesCount: number;
}) {
  if (code.maxUses === null) {
    return code.usesCount === 1 ? "1 use" : `${code.usesCount} uses`;
  }

  const remaining = Math.max(0, code.maxUses - code.usesCount);
  if (remaining === 0) {
    return `Used up · ${code.usesCount} / ${code.maxUses}`;
  }

  return `${remaining} of ${code.maxUses} uses left`;
}

export function formatDiscountCodeValidity(
  validUntil: string | null,
  todayIso: string,
) {
  if (!validUntil) {
    return "No expiry date";
  }

  const formatted = formatDiscountCodeDate(validUntil);
  if (validUntil === todayIso) {
    return `Valid through today · ${formatted}`;
  }
  if (validUntil < todayIso) {
    return `Expired ${formatted}`;
  }

  return `Valid through ${formatted}`;
}

export function formatDiscountCodeDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}

export function validateDiscountCodeForBooking(
  code: DiscountCode,
  roomId: string,
  todayIso: string,
): DiscountCodeValidationResult {
  if (isDiscountCodeExpired(code.validUntil, todayIso)) {
    return { ok: false, reason: "expired" };
  }

  if (!code.active) {
    return { ok: false, reason: "inactive" };
  }

  if (code.maxUses !== null && code.usesCount >= code.maxUses) {
    return { ok: false, reason: "exhausted" };
  }

  if (code.roomId && code.roomId !== roomId) {
    return { ok: false, reason: "wrong_room" };
  }

  return { ok: true, code };
}

export function discountCodeValidationMessage(reason: DiscountCodeValidationReason) {
  switch (reason) {
    case "not_found":
      return "Code not recognized.";
    case "inactive":
      return "This code is no longer available.";
    case "expired":
      return "This code has expired.";
    case "exhausted":
      return "This code has reached its use limit.";
    case "wrong_room":
      return "This code doesn't apply to this room.";
    default:
      return "This code can't be used for this stay.";
  }
}

export function mapDiscountCodeRow(row: DiscountCodeRow): DiscountCode {
  return {
    id: row.id,
    code: row.code,
    percentOff: row.percent_off,
    roomId: row.room_id,
    validUntil: row.valid_until,
    maxUses: row.max_uses,
    usesCount: row.uses_count,
    label: row.label,
    active: row.active,
    createdAt: row.created_at,
  };
}
