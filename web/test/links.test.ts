import { test } from "node:test";
import assert from "node:assert/strict";
import { isExternalHref, linkAttrs } from "../lib/links";

test("links to another site are external", () => {
  for (const href of ["https://example.com", "http://example.com/a", "//example.com", " HTTPS://Example.com "]) {
    assert.equal(isExternalHref(href), true, href);
  }
});

test("pages on this site, anchors and mail links are not", () => {
  for (const href of ["/about", "/", "#top", "mailto:me@example.com", "about", "/p/https://x.com"]) {
    assert.equal(isExternalHref(href), false, href);
  }
});

test("only external links get a new tab and rel", () => {
  assert.deepEqual(linkAttrs("https://example.com"), { target: "_blank", rel: "noopener noreferrer" });
  assert.deepEqual(linkAttrs("/about"), {});
});
