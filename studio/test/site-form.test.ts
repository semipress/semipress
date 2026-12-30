import { test } from "node:test";
import assert from "node:assert/strict";
import { fromFile, getPath, imageChoices, isExternalLink, linkAddressHint, normalizeSite, pageLinkChoices, setPath, pageAddress, postAddress, SITE_SECTIONS, siteAddress, siteChanges } from "../lib/site-form.ts";

const DATA = { site_title: "T", hero: { headline: "H", subheadline: "S" }, nav: [{ label: "About", href: "/about" }], creator_bio: "Hi" };

test("reads and sets dotted paths without mutating", () => {
  assert.equal(getPath(DATA, "hero.headline"), "H");
  const next = setPath(DATA, "images.logo", "assets/logo.png");
  assert.deepEqual(next.images, { logo: "assets/logo.png" });
  assert.equal("images" in DATA, false);
});

test("no edits means no changes", () => {
  assert.deepEqual(siteChanges({ data: DATA, theme: {} }, { data: structuredClone(DATA), theme: {} }), {});
});

test("changes are per top-level key; blanks and empty sections are removed", () => {
  const after = setPath(setPath(DATA, "hero.subheadline", ""), "creator_bio", "");
  assert.deepEqual(siteChanges({ data: DATA, theme: {} }, { data: after, theme: {} }), { hero: { headline: "H" }, creator_bio: null });
  const blankLinks = { ...DATA, nav: [{ label: "", href: "" }] };
  assert.deepEqual(siteChanges({ data: DATA, theme: {} }, { data: blankLinks, theme: {} }), { nav: null });
  assert.deepEqual(normalizeSite({ ...DATA, images: { logo: "" } }, {}), DATA);
  assert.deepEqual(siteChanges({ data: DATA, theme: {} }, { data: DATA, theme: { colors: { accent: "#000" } } }), {
    theme: { colors: { accent: "#000" } },
  });
});

test("the watermark can't be an .ico", () => {
  assert.deepEqual(imageChoices("images.watermark", ["a.png", "b.ico"]), ["a.png"]);
  assert.deepEqual(imageChoices("images.favicon", ["a.png", "b.ico"]), ["a.png", "b.ico"]);
  assert.deepEqual(imageChoices("images.social", ["a.png", "b.JPG", "c.jpeg", "d.svg", "e.webp", "f.ico"]), ["a.png", "b.JPG", "c.jpeg"]);
});

test("a file that still says `bio` shows it as the creator bio and renames it when edited", () => {
  const { creator_bio, ...rest } = DATA;
  const legacy = { ...rest, bio: creator_bio };
  assert.deepEqual(fromFile(legacy), { ...rest, creator_bio: "Hi" });
  assert.deepEqual(siteChanges({ data: legacy, theme: {} }, { data: fromFile(legacy), theme: {} }), {});
  assert.deepEqual(siteChanges({ data: legacy, theme: {} }, { data: { ...fromFile(legacy), creator_bio: "Me" }, theme: {} }), {
    creator_bio: "Me",
    bio: null,
  });
});

test("Email has its own section after Newsletter", () => {
  const titles = SITE_SECTIONS.map((s) => s.title);
  assert.equal(titles[titles.indexOf("Newsletter") + 1], "Email");
  assert.deepEqual(SITE_SECTIONS.find((s) => s.title === "Email")!.fields, ["email.from", "email.reply_to"]);
});

test("a saved site with only email.from leaves email.reply_to out", () => {
  const onlyFrom = setPath(DATA, "email.from", "Pub <hello@example.com>");
  assert.deepEqual(normalizeSite(setPath(onlyFrom, "email.reply_to", ""), {}).email, { from: "Pub <hello@example.com>" });
  assert.deepEqual(normalizeSite(setPath(DATA, "email.from", ""), {}).email, undefined);
});

test("isExternalLink tells another site from a page on this one", () => {
  assert.equal(isExternalLink("https://example.com/podcast"), true);
  assert.equal(isExternalLink("//example.com"), true);
  assert.equal(isExternalLink("/about"), false);
  assert.equal(isExternalLink("mailto:me@example.com"), false);
});

test("linkAddressHint says what to fix, and stays quiet for good addresses", () => {
  for (const ok of ["", "/about", "/", "https://example.com", "mailto:me@example.com", "#top"]) assert.equal(linkAddressHint(ok), null, ok);
  for (const bad of ["about", "example.com", "www.example.com/x"]) assert.match(linkAddressHint(bad) ?? "", /Start with \//, bad);
});

test("pageLinkChoices lists pages that have an address, as links", () => {
  assert.deepEqual(
    pageLinkChoices([{ title: "About", slug: "about" }, { title: "Broken", slug: "" }]),
    [{ label: "About", href: "/about" }],
  );
});

test("siteAddress gives the site's address from site.yml, only for http(s)", () => {
  assert.equal(siteAddress({ site_url: "https://example.com" }), "https://example.com");
  assert.equal(siteAddress({ site_url: " https://example.com/ " }), "https://example.com");
  assert.equal(siteAddress({ site_url: "http://localhost:3000" }), "http://localhost:3000");
  for (const bad of [undefined, "", "example.com", "javascript:alert(1)", "ftp://example.com", 5]) assert.equal(siteAddress({ site_url: bad }), null, String(bad));
});

test("postAddress builds the live address of a post, or nothing without an address or a usable slug", () => {
  assert.equal(postAddress("https://example.com", "hello-world"), "https://example.com/p/hello-world");
  assert.equal(postAddress(null, "hello-world"), null);
  assert.equal(postAddress(undefined, "hello-world"), null);
  for (const bad of ["", "Hello", "a/b", "a b", "../x", "-a"]) assert.equal(postAddress("https://example.com", bad), null, bad);
});

test("pageAddress builds the live address of a page, or nothing without an address or a usable slug", () => {
  assert.equal(pageAddress("https://example.com", "about"), "https://example.com/about");
  assert.equal(pageAddress(null, "about"), null);
  for (const bad of ["", "About", "a/b", "../x"]) assert.equal(pageAddress("https://example.com", bad), null, bad);
});
