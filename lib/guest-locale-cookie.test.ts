import assert from "node:assert/strict";
import test from "node:test";
import { languageChoiceHref } from "./guest-locale-cookie";

test("home language choice stays on a clean root URL before dates are previewed", () => {
  assert.equal(languageChoiceHref("/", "", "th"), "/");
  assert.equal(languageChoiceHref("/", "lang=en", "th"), "/");
});

test("home language choice keeps stay dates after the guest previewed rooms", () => {
  assert.equal(
    languageChoiceHref("/", "arrival=2026-12-24&departure=2026-12-25", "th"),
    "/?arrival=2026-12-24&departure=2026-12-25&lang=th",
  );
});

test("other pages still carry the language query", () => {
  assert.equal(languageChoiceHref("/gallery", "", "th"), "/gallery?lang=th");
});
