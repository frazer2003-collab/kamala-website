import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  checkNamedRateLimit,
  checkRateLimit,
  createMemorySharedRateLimitStore,
  parseSharedRateLimitRpcResult,
  REQUEST_RATE_LIMITS,
  resetRequestRateLimitForTests,
} from "./request-rate-limit";
import {
  checkNamedRateLimitShared,
  setSharedRateLimitStoreForTests,
} from "./request-rate-limit-shared";
import {
  guestRateLimitMessage,
  staffRateLimitMessage,
} from "./request-rate-limit-copy";

describe("request rate limit", () => {
  it("lets a normal request through and rejects a burst over the limit", () => {
    resetRequestRateLimitForTests();
    const options = { windowMs: 60_000, max: 3 };
    assert.equal(checkRateLimit("burst-ip", options).ok, true);
    assert.equal(checkRateLimit("burst-ip", options).ok, true);
    assert.equal(checkRateLimit("burst-ip", options).ok, true);
    const blocked = checkRateLimit("burst-ip", options);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) {
      assert.ok(blocked.retryAfterSec > 0);
    }
  });

  it("keeps buckets and connections independent", () => {
    resetRequestRateLimitForTests();
    for (let i = 0; i < REQUEST_RATE_LIMITS.login.max; i += 1) {
      assert.equal(checkNamedRateLimit("login", "10.0.0.1").ok, true);
    }
    assert.equal(checkNamedRateLimit("login", "10.0.0.1").ok, false);
    assert.equal(checkNamedRateLimit("login", "10.0.0.2").ok, true);
    assert.equal(checkNamedRateLimit("booking", "10.0.0.1").ok, true);
  });

  it("allows another request after the window moves on", () => {
    resetRequestRateLimitForTests();
    const options = { windowMs: 1_000, max: 1 };
    const start = 5_000;
    assert.equal(checkRateLimit("window-ip", options, start).ok, true);
    assert.equal(checkRateLimit("window-ip", options, start + 100).ok, false);
    assert.equal(checkRateLimit("window-ip", options, start + 1_001).ok, true);
  });

  it("keeps named limits generous enough for normal guest and staff use", () => {
    assert.ok(REQUEST_RATE_LIMITS.login.max >= 20);
    assert.ok(REQUEST_RATE_LIMITS.booking.max >= 20);
    assert.ok(REQUEST_RATE_LIMITS.quote.max >= 60);
    assert.ok(REQUEST_RATE_LIMITS.availability.max >= 60);
    assert.ok(REQUEST_RATE_LIMITS.chatPoll.max >= 120);
    assert.ok(REQUEST_RATE_LIMITS.homeSearch.max >= 30);
  });

  it("returns English and Thai errors for guests and staff", () => {
    assert.notEqual(guestRateLimitMessage("en"), guestRateLimitMessage("th"));
    assert.match(guestRateLimitMessage("th"), /คำขอ/);
    assert.notEqual(
      staffRateLimitMessage("en", "login"),
      staffRateLimitMessage("th", "login"),
    );
    assert.match(staffRateLimitMessage("th", "login"), /เข้าสู่ระบบ/);
  });

  it("shares one counter across two instances and rejects the burst", async () => {
    const store = createMemorySharedRateLimitStore();
    setSharedRateLimitStoreForTests(store);
    try {
      const instanceA = () => checkNamedRateLimitShared("login", "10.0.0.9");
      const instanceB = () => checkNamedRateLimitShared("login", "10.0.0.9");

      assert.equal((await instanceA()).ok, true);
      for (let i = 1; i < REQUEST_RATE_LIMITS.login.max; i += 1) {
        const next = i % 2 === 0 ? instanceA : instanceB;
        assert.equal((await next()).ok, true);
      }
      const blocked = await instanceB();
      assert.equal(blocked.ok, false);
      if (!blocked.ok) {
        assert.ok(blocked.retryAfterSec > 0);
      }
      assert.equal((await checkNamedRateLimitShared("login", "10.0.0.8")).ok, true);
    } finally {
      setSharedRateLimitStoreForTests(null);
    }
  });

  it("reads the shared RPC result and treats a missing row as blocked", () => {
    assert.deepEqual(parseSharedRateLimitRpcResult([{ ok: true, retry_after_sec: 0 }]), {
      ok: true,
    });
    const blocked = parseSharedRateLimitRpcResult([
      { ok: false, retry_after_sec: 42 },
    ]);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) {
      assert.equal(blocked.retryAfterSec, 42);
    }
    assert.equal(parseSharedRateLimitRpcResult(null).ok, false);
  });

  it("ships SQL that stores the shared counters", () => {
    const migration = readFileSync(
      new URL("../supabase/migrate-request-rate-limits.sql", import.meta.url),
      "utf8",
    );
    const schema = readFileSync(
      new URL("../supabase/schema.sql", import.meta.url),
      "utf8",
    );
    for (const sql of [migration, schema]) {
      assert.match(sql, /create table if not exists public\.request_rate_limits/);
      assert.match(sql, /check_request_rate_limit/);
      assert.match(sql, /for update/);
      assert.match(sql, /grant execute on function public\.check_request_rate_limit/);
    }
  });
});
