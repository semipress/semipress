import { test } from "node:test";
import assert from "node:assert/strict";
import { leavesThePage, type ClickInfo } from "../lib/unsaved-guard.ts";

const HERE = "http://127.0.0.1:4000/site";
const click = (href: string, extra: Partial<ClickInfo> = {}, link: Partial<NonNullable<ClickInfo["link"]>> = {}): ClickInfo => ({
  defaultPrevented: false,
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  link: { href, target: "", download: false, ...link },
  ...extra,
});

test("a click on another Studio page is held back", () => {
  for (const href of ["/", "/pages", "/posts/hello", "http://127.0.0.1:4000/series", "/site?x=1"]) assert.equal(leavesThePage(click(href), HERE), true, href);
});

test("a link to another site is held back too", () => {
  assert.equal(leavesThePage(click("https://example.com"), HERE), true);
});

test("nothing is lost, so nothing is held back", () => {
  assert.equal(leavesThePage(click("/site#theme"), HERE), false);
  assert.equal(leavesThePage(click("#theme"), HERE), false);
  assert.equal(leavesThePage(click("mailto:me@example.com"), HERE), false);
  assert.equal(leavesThePage({ ...click("/"), link: null }, HERE), false);
  assert.equal(leavesThePage(click("/", { defaultPrevented: true }), HERE), false);
  assert.equal(leavesThePage(click("/", { button: 1 }), HERE), false);
  assert.equal(leavesThePage(click("/", { metaKey: true }), HERE), false);
  assert.equal(leavesThePage(click("/", {}, { target: "_blank" }), HERE), false);
  assert.equal(leavesThePage(click("/file.zip", {}, { download: true }), HERE), false);
});
