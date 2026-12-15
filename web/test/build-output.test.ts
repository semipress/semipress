import { test } from "node:test";
import assert from "node:assert/strict";
import { outputMode } from "../lib/build-output.ts";

test("by default the build is the normal one (what Vercel expects)", () => {
  assert.equal(outputMode({}), undefined);
  assert.equal(outputMode({ SEMIPRESS_OUTPUT: "" }), undefined);
});

test("SEMIPRESS_OUTPUT=standalone gives the self-contained build any Node host can run", () => {
  assert.equal(outputMode({ SEMIPRESS_OUTPUT: "standalone" }), "standalone");
});

test("an unknown value stops the build with a message the writer can act on", () => {
  assert.throws(
    () => outputMode({ SEMIPRESS_OUTPUT: "export" }),
    /SEMIPRESS_OUTPUT.*standalone.*export/,
  );
});
