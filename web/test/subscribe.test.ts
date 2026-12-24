// web/test/subscribe.test.tsx
// The subscribe box is a plain button that opens the writer's own signup page. It does not ask for
// an email: providers differ in whether they fill one in, so we don't pretend to.
import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Next compiles JSX with the automatic runtime; plain tsx here uses the classic one.
(globalThis as { React?: typeof React }).React = React;
const { Subscribe } = await import("../components/Subscribe.tsx");

test("renders a Subscribe link to the signup page, opening in a new tab, with no email field", () => {
  const html = renderToStaticMarkup(Subscribe({ url: "https://example.beehiiv.com/subscribe" }) as never);
  assert.match(html, /<a [^>]*href="https:\/\/example\.beehiiv\.com\/subscribe"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener"/);
  assert.match(html, />Subscribe</);
  assert.doesNotMatch(html, /<form|<input|email/i);
});

test("renders nothing without a signup address", () => {
  assert.equal(Subscribe({ url: null }), null);
});
