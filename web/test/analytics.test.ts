import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsScript } from "../lib/analytics";

test("no setting, no script", () => {
  assert.equal(analyticsScript(null), null);
  assert.equal(analyticsScript(undefined), null);
});

test("each provider gets its own script and id attribute", () => {
  assert.deepEqual(analyticsScript({ provider: "plausible", id: "example.com" }), { src: "https://plausible.io/js/script.js", attrs: { "data-domain": "example.com" } });
  assert.deepEqual(analyticsScript({ provider: "umami", id: "abc-1" }), { src: "https://cloud.umami.is/script.js", attrs: { "data-website-id": "abc-1" } });
  assert.deepEqual(analyticsScript({ provider: "fathom", id: "ABCDEFGH" }), { src: "https://cdn.usefathom.com/script.js", attrs: { "data-site": "ABCDEFGH" } });
  assert.deepEqual(analyticsScript({ provider: "simple-analytics" }), { src: "https://scripts.simpleanalyticscdn.com/latest.js", attrs: {} });
  assert.deepEqual(analyticsScript({ provider: "cloudflare", id: "0123abcd" }), {
    src: "https://static.cloudflareinsights.com/beacon.min.js",
    attrs: { "data-cf-beacon": '{"token":"0123abcd"}' },
  });
});

test("a self-hosted script address replaces the service's, only when it's https", () => {
  assert.equal(analyticsScript({ provider: "plausible", id: "a.com", script_url: "https://stats.a.com/js/script.js" })?.src, "https://stats.a.com/js/script.js");
  assert.equal(analyticsScript({ provider: "umami", id: "x", script_url: "http://u.a.com/s.js" })?.src, "https://cloud.umami.is/script.js");
  assert.equal(analyticsScript({ provider: "umami", id: "x", script_url: "javascript:alert(1)" })?.src, "https://cloud.umami.is/script.js");
  assert.equal(analyticsScript({ provider: "fathom", id: "A", script_url: "https://evil.example/x.js" })?.src, "https://cdn.usefathom.com/script.js");
});

test("an unknown provider or an unsafe id gives no script", () => {
  assert.equal(analyticsScript({ provider: "google", id: "x" }), null);
  assert.equal(analyticsScript({ provider: "plausible" }), null);
  assert.equal(analyticsScript({ provider: "plausible", id: '"><script>alert(1)</script>' }), null);
});
