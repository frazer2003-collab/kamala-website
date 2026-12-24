import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { describe, it } from "node:test";
import { getTodayIso } from "./calendar";
import {
  discountCodeTiming,
  formatDiscountCodeUses,
  formatDiscountCodeValidity,
  isDiscountCodeExpired,
  partitionStaffDiscountCodes,
  validateDiscountCodeForBooking,
  type DiscountCode,
} from "./discount-codes";
import {
  getDiscountCodeByNormalizedCode,
  getStaffDiscountCodes,
} from "./discount-codes-store";
import { getLocalDiscountCodeMockPath } from "./discount-codes-local-mock";

function code(overrides: Partial<DiscountCode> = {}): DiscountCode {
  return {
    id: "code-1",
    code: "WELCOME10",
    percentOff: 10,
    roomId: null,
    validUntil: null,
    maxUses: null,
    usesCount: 0,
    label: null,
    active: true,
    createdAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("discount code expiry", () => {
  it("treats a code as expired only after its valid-until day", () => {
    assert.equal(isDiscountCodeExpired("2026-12-24", "2026-12-24"), false);
    assert.equal(isDiscountCodeExpired("2026-12-23", "2026-12-24"), true);
    assert.equal(isDiscountCodeExpired(null, "2026-12-24"), false);
  });

  it("rejects an expired code at checkout even if it is still marked active", () => {
    const result = validateDiscountCodeForBooking(
      code({ validUntil: "2026-12-23", active: true }),
      "garden",
      "2026-12-24",
    );

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.reason, "expired");
    }
  });

  it("keeps a code usable on its last valid day", () => {
    const result = validateDiscountCodeForBooking(
      code({ validUntil: "2026-12-24" }),
      "garden",
      "2026-12-24",
    );

    assert.equal(result.ok, true);
  });
});

describe("staff discount code listing", () => {
  it("drops expired codes from the staff lists and keeps disabled or used-up codes", () => {
    const partitioned = partitionStaffDiscountCodes(
      [
        code({ id: "live", code: "LIVE10", validUntil: "2026-12-30" }),
        code({
          id: "expired",
          code: "OLDCODE",
          validUntil: "2026-12-20",
        }),
        code({ id: "disabled", code: "OFF10", active: false }),
        code({
          id: "exhausted",
          code: "USED5",
          maxUses: 5,
          usesCount: 5,
        }),
      ],
      "2026-12-24",
    );

    assert.deepEqual(
      partitioned.live.map((item) => item.code),
      ["LIVE10"],
    );
    assert.deepEqual(
      partitioned.inactive.map((item) => item.code).sort(),
      ["OFF10", "USED5"],
    );
    assert.deepEqual(partitioned.expiredIds, ["expired"]);
  });

  it("sorts live codes by soonest expiry first", () => {
    const partitioned = partitionStaffDiscountCodes(
      [
        code({
          id: "later",
          code: "LATER",
          validUntil: "2026-12-31",
          createdAt: "2026-12-02T00:00:00.000Z",
        }),
        code({
          id: "open",
          code: "OPEN",
          validUntil: null,
          createdAt: "2026-12-03T00:00:00.000Z",
        }),
        code({
          id: "soon",
          code: "SOON",
          validUntil: "2026-12-25",
          createdAt: "2026-12-01T00:00:00.000Z",
        }),
      ],
      "2026-12-24",
    );

    assert.deepEqual(
      partitioned.live.map((item) => item.code),
      ["SOON", "LATER", "OPEN"],
    );
  });

  it("labels remaining uses and the last valid day for staff", () => {
    assert.equal(
      formatDiscountCodeUses({ maxUses: 8, usesCount: 3 }),
      "5 of 8 uses left",
    );
    assert.equal(
      formatDiscountCodeValidity("2026-12-24", "2026-12-24"),
      "Valid through today · Dec 24, 2026",
    );
    assert.equal(discountCodeTiming(code({ active: false }), "2026-12-24"), "disabled");
  });
});

describe("local mock expired code deletion", () => {
  it("deletes expired codes from storage on staff list and checkout lookup", async () => {
    const previousMock = process.env.KAMALA_LOCAL_DISCOUNT_MOCK;
    const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const previousKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.KAMALA_LOCAL_DISCOUNT_MOCK = "1";
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const mockPath = getLocalDiscountCodeMockPath();
    await rm(mockPath, { force: true });

    try {
      const lookedUp = await getDiscountCodeByNormalizedCode("OLDCODE");
      assert.equal(lookedUp?.code, "OLDCODE");
      assert.equal(
        validateDiscountCodeForBooking(lookedUp!, "garden", getTodayIso()).ok,
        false,
      );

      const storedAfterLookup = JSON.parse(await readFile(mockPath, "utf8")) as Array<{
        code: string;
      }>;
      assert.equal(
        storedAfterLookup.some((row) => row.code === "OLDCODE"),
        false,
      );

      await rm(mockPath, { force: true });
      const listed = await getStaffDiscountCodes();
      assert.equal(
        listed.some((item) => item.code === "OLDCODE"),
        false,
      );
      const storedAfterList = JSON.parse(await readFile(mockPath, "utf8")) as Array<{
        code: string;
      }>;
      assert.equal(
        storedAfterList.some((row) => row.code === "OLDCODE"),
        false,
      );
      assert.equal(
        listed.some((item) => item.code === "WELCOME10"),
        true,
      );
    } finally {
      await rm(mockPath, { force: true });
      if (previousMock === undefined) {
        delete process.env.KAMALA_LOCAL_DISCOUNT_MOCK;
      } else {
        process.env.KAMALA_LOCAL_DISCOUNT_MOCK = previousMock;
      }
      if (previousUrl === undefined) {
        delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      } else {
        process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
      }
      if (previousKey === undefined) {
        delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      } else {
        process.env.SUPABASE_SERVICE_ROLE_KEY = previousKey;
      }
    }
  });
});
