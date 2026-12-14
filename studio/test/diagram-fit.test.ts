import { test } from "node:test";
import assert from "node:assert/strict";
import { SIZE_MESSAGE, fitScale, parseSizeMessage, withMeasure } from "../lib/diagram-fit.ts";

test("a diagram that fits is shown at its own size", () => {
  assert.equal(fitScale({ width: 600, height: 300 }, { width: 1000, height: 500 }), 1);
});

test("a wide diagram is scaled to the width, a tall one to the height", () => {
  assert.equal(fitScale({ width: 1600, height: 400 }, { width: 800, height: 800 }), 0.5);
  assert.equal(fitScale({ width: 400, height: 1600 }, { width: 800, height: 400 }), 0.25);
});

test("the tighter of the two limits wins", () => {
  // 1600 x 900 into 1100 x 500: width allows 0.6875, height allows 0.5555…
  assert.ok(Math.abs(fitScale({ width: 1600, height: 900 }, { width: 1100, height: 500 }) - 500 / 900) < 1e-9);
});

test("an area that hasn't been measured yet, or a broken size, doesn't hide the diagram", () => {
  assert.equal(fitScale({ width: 1600, height: 900 }, { width: 0, height: 0 }), 1);
  assert.equal(fitScale({ width: 0, height: 0 }, { width: 800, height: 600 }), 1);
});

test("the scale never goes below a tenth", () => {
  assert.equal(fitScale({ width: 10000, height: 10000 }, { width: 100, height: 100 }), 0.1);
});

test("a size message is accepted only with a positive, finite box", () => {
  const ok = { type: SIZE_MESSAGE, x: 8, y: 8, width: 1600, height: 900, pageWidth: 1616 };
  assert.deepEqual(parseSizeMessage(ok), { x: 8, y: 8, width: 1600, height: 900, pageWidth: 1616 });
  assert.equal(parseSizeMessage({ ...ok, type: "other" }), null);
  assert.equal(parseSizeMessage({ ...ok, width: 0 }), null);
  assert.equal(parseSizeMessage({ ...ok, height: Number.NaN }), null);
  assert.equal(parseSizeMessage({ ...ok, x: "8" }), null);
  assert.equal(parseSizeMessage("hello"), null);
  assert.equal(parseSizeMessage(null), null);
});

test("the measuring script goes just before </body>, or at the end of a fragment", () => {
  const page = "<!doctype html><html><body><div>x</div></body></html>";
  const out = withMeasure(page);
  assert.match(out, /<div>x<\/div><script>[\s\S]*semipress-diagram-size[\s\S]*<\/script><\/body><\/html>$/);
  assert.equal(withMeasure("<div>x</div>").startsWith("<div>x</div><script>"), true);
});

test("the measuring script uses the same root as the renderer", () => {
  const out = withMeasure("<body></body>");
  assert.ok(out.includes("body > div"), "canvas pages: the first div under <body>");
  assert.ok(out.includes("#erd svg"), "mermaid pages: the rendered svg");
});
