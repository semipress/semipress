import { test } from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config.ts";

test("every Studio response says it can't be framed by another site, isn't sniffed and doesn't leak its address", async () => {
  const rules = await nextConfig.headers!();
  const all = rules.find((r) => r.source === "/:path*");
  assert.ok(all, "a rule for every path");
  const h = Object.fromEntries(all.headers.map((x) => [x.key.toLowerCase(), x.value]));
  assert.equal(h["x-content-type-options"], "nosniff");
  assert.equal(h["x-frame-options"], "SAMEORIGIN");
  assert.match(h["content-security-policy"], /frame-ancestors 'self'/);
  assert.equal(h["referrer-policy"], "same-origin");
});

test("Next's dev endpoints refuse requests from other sites (they run before the Studio's login)", () => {
  assert.deepEqual(nextConfig.allowedDevOrigins, []);
});
