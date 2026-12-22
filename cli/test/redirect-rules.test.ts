import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRedirects } from "../src/sync/redirect-rules.ts";
import { ValidationError } from "../src/errors.ts";

const bad = (value: unknown, re: RegExp) => assert.throws(() => parseRedirects(value), (e: unknown) => e instanceof ValidationError && re.test(e.message));

test("no redirects is an empty list", () => {
  assert.deepEqual(parseRedirects(undefined), []);
  assert.deepEqual(parseRedirects([]), []);
});

test("good rules are kept in order", () => {
  const rules = [
    { from: "/s/:section", to: "/series/:section" },
    { from: "/about-me", to: "/about" },
    { from: "/blog/*", to: "https://example.com/:splat" },
  ];
  assert.deepEqual(parseRedirects(rules), rules);
});

test("it must be a list of from and to pairs", () => {
  bad("/a", /redirects/);
  bad([{ from: "/a" }], /to/);
  bad([{ to: "/a" }], /from/);
  bad([{ from: "/a", to: "/b", extra: 1 }], /extra/);
  bad(["/a"], /redirects/);
});

test("the old address starts with / and has no ?, # or spaces", () => {
  bad([{ from: "a", to: "/b" }], /from/);
  bad([{ from: "/a?x=1", to: "/b" }], /from/);
  bad([{ from: "/a#top", to: "/b" }], /from/);
  bad([{ from: "/a b", to: "/b" }], /from/);
  bad([{ from: "/", to: "/b" }], /home page/);
});

test("the new address is a path or a web address", () => {
  bad([{ from: "/a", to: "b" }], /to/);
  bad([{ from: "/a", to: "javascript:alert(1)" }], /to/);
  bad([{ from: "/a", to: "//evil.example" }], /to/);
  parseRedirects([{ from: "/a", to: "http://example.com/x" }]);
});

test("every :name in the new address must be in the old one", () => {
  bad([{ from: "/s/:section", to: "/series/:name" }], /:name/);
  bad([{ from: "/a", to: "/b/:splat" }], /:splat/);
  parseRedirects([{ from: "/a/*", to: "/b/:splat" }]);
});

test("* only works as the last part", () => {
  bad([{ from: "/a/*/b", to: "/c" }], /\*/);
});

test("an address that can't be reached through the site's pages is refused", () => {
  bad([{ from: "/api/thing", to: "/b" }], /api/);
  bad([{ from: "/_next/x", to: "/b" }], /_next/);
});

test("a rule that sends an address to itself is refused", () => {
  bad([{ from: "/a", to: "/a" }], /itself/);
});

test("the same old address twice is refused, so the second can't silently never work", () => {
  bad([{ from: "/a", to: "/b" }, { from: "/a", to: "/c" }], /twice/);
});

test("there is a limit on how many", () => {
  bad(Array.from({ length: 501 }, (_, i) => ({ from: `/a${i}`, to: "/b" })), /500/);
});

test("a port number in a web address isn't taken for a :name", () => {
  parseRedirects([{ from: "/a", to: "https://example.com:8080/x" }]);
});
