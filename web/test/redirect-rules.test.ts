import { test } from "node:test";
import assert from "node:assert/strict";
import { matchRedirect } from "../lib/redirect-rules.ts";

const rules = [
  { from: "/s/:section", to: "/series/:section" },
  { from: "/about-me", to: "/about" },
  { from: "/:year/:month/:slug", to: "/p/:slug" },
  { from: "/podcast", to: "https://podcast.example.com" },
  { from: "/blog/*", to: "/p/:splat" },
];

test("a plain address goes where the list says", () => {
  assert.equal(matchRedirect("/about-me", rules), "/about");
});

test("a :name in the old address fills the same :name in the new one", () => {
  assert.equal(matchRedirect("/s/guides", rules), "/series/guides");
  assert.equal(matchRedirect("/2021/03/my-post", rules), "/p/my-post");
});

test("a :name matches one part of the address, not several", () => {
  assert.equal(matchRedirect("/s/guides/extra", rules.slice(0, 2)), null);
});

test("a trailing slash makes no difference", () => {
  assert.equal(matchRedirect("/about-me/", rules), "/about");
  assert.equal(matchRedirect("/s/guides/", rules), "/series/guides");
});

test("a trailing * takes the rest of the address", () => {
  const blog = [{ from: "/blog/*", to: "/p/:splat" }];
  assert.equal(matchRedirect("/blog/2020/a-post", blog), "/p/2020/a-post");
  assert.equal(matchRedirect("/blog/a-post", blog), "/p/a-post");
  assert.equal(matchRedirect("/blog", blog), null);
});

test("a full web address as the target is kept as it is", () => {
  assert.equal(matchRedirect("/podcast", rules), "https://podcast.example.com");
});

test("the first rule that matches wins", () => {
  assert.equal(matchRedirect("/x/y/z", [{ from: "/x/:a/:b", to: "/one" }, { from: "/x/y/z", to: "/two" }]), "/one");
});

test("an address no rule covers gives null", () => {
  assert.equal(matchRedirect("/nothing", rules), null);
  assert.equal(matchRedirect("/", rules), null);
  assert.equal(matchRedirect("/about-me", []), null);
});

test("it never redirects an address to itself", () => {
  assert.equal(matchRedirect("/same", [{ from: "/same", to: "/same" }]), null);
});

test("the address's own encoding is kept when it is moved into the new one", () => {
  assert.equal(matchRedirect("/s/caf%C3%A9", rules), "/series/caf%C3%A9");
});

test("a port number in a web address is left alone", () => {
  assert.equal(matchRedirect("/a", [{ from: "/a", to: "https://example.com:8080/x" }]), "https://example.com:8080/x");
});
