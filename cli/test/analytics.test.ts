// cli/test/analytics.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAnalytics } from "../src/sync/analytics.ts";
import { ValidationError } from "../src/errors.ts";

test("no setting means no analytics", () => {
  assert.equal(parseAnalytics(undefined), null);
  assert.equal(parseAnalytics(null), null);
});

test("accepts each provider with its id", () => {
  assert.deepEqual(parseAnalytics({ provider: "plausible", id: "example.com" }), { provider: "plausible", id: "example.com" });
  assert.deepEqual(parseAnalytics({ provider: "umami", id: "3f9a1c2e-0000-4000-8000-123456789abc" }), { provider: "umami", id: "3f9a1c2e-0000-4000-8000-123456789abc" });
  assert.deepEqual(parseAnalytics({ provider: "fathom", id: "ABCDEFGH" }), { provider: "fathom", id: "ABCDEFGH" });
  assert.deepEqual(parseAnalytics({ provider: "cloudflare", id: "0123abcd" }), { provider: "cloudflare", id: "0123abcd" });
  assert.deepEqual(parseAnalytics({ provider: "simple-analytics" }), { provider: "simple-analytics" });
});

test("self-hosted Plausible and Umami take a script_url", () => {
  assert.equal(parseAnalytics({ provider: "plausible", id: "a.com", script_url: "https://stats.a.com/js/script.js" })?.script_url, "https://stats.a.com/js/script.js");
  assert.equal(parseAnalytics({ provider: "umami", id: "x1", script_url: "https://u.a.com/script.js" })?.script_url, "https://u.a.com/script.js");
});

test("refuses what it can't use, with a message naming the fix", () => {
  const refuses = (v: unknown, re: RegExp) => assert.throws(() => parseAnalytics(v), (e: unknown) => e instanceof ValidationError && re.test((e as Error).message));
  refuses("plausible", /mapping/);
  refuses([], /mapping/);
  refuses({ provider: "google" }, /provider/);
  refuses({ provider: "plausible" }, /needs an "id"/);
  refuses({ provider: "plausible", id: "has space" }, /"id" may only/);
  refuses({ provider: "plausible", id: '"><script>' }, /"id" may only/);
  refuses({ provider: "fathom", id: "A", script_url: "https://x.com/s.js" }, /script_url/);
  refuses({ provider: "plausible", id: "a.com", script_url: "http://x.com/s.js" }, /https/);
  refuses({ provider: "plausible", id: "a.com", script_url: "javascript:alert(1)" }, /https/);
  refuses({ provider: "plausible", id: "a.com", script_url: "https://u:p@x.com/s.js" }, /sign-in/);
  refuses({ provider: "plausible", id: "a.com", snippet: "<script>" }, /unknown key "snippet"/);
});
