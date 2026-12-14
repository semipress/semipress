import { test } from "node:test";
import assert from "node:assert/strict";
import { pickBlock, stripSourceAttrs } from "../lib/preview-sync.ts";

const B = (start: number, end: number) => ({ start, end });

test("the cursor picks the block it is inside", () => {
  const blocks = [B(0, 7), B(9, 25), B(27, 40)];
  assert.equal(pickBlock(blocks, 0), 0);
  assert.equal(pickBlock(blocks, 7), 0, "the end of a block still counts as inside it");
  assert.equal(pickBlock(blocks, 12), 1);
  assert.equal(pickBlock(blocks, 40), 2);
});

test("a cursor in the blank line between blocks picks the block above", () => {
  assert.equal(pickBlock([B(0, 7), B(9, 25)], 8), 0);
});

test("a cursor above every block picks the first, and past the end the last", () => {
  assert.equal(pickBlock([B(5, 12), B(14, 30)], 0), 0);
  assert.equal(pickBlock([B(5, 12), B(14, 30)], 500), 1);
});

test("the innermost block wins: a list item over its list", () => {
  // ul 0-30, li 0-8, li 9-30; blocks are in document order.
  const blocks = [B(0, 30), B(0, 8), B(9, 30)];
  assert.equal(pickBlock(blocks, 3), 1);
  assert.equal(pickBlock(blocks, 20), 2);
});

test("no blocks, no pick", () => {
  assert.equal(pickBlock([], 3), -1);
});

test("source attributes are stripped for comparing blocks", () => {
  const a = '<p data-src-start="10" data-src-end="30">Hi</p>';
  const b = '<p data-src-start="12" data-src-end="32">Hi</p>';
  assert.equal(stripSourceAttrs(a), "<p>Hi</p>");
  assert.equal(stripSourceAttrs(a), stripSourceAttrs(b));
  assert.notEqual(stripSourceAttrs(a), stripSourceAttrs(b.replace("Hi", "Ho")));
});
