import { test } from "node:test";
import assert from "node:assert/strict";
import { loadDismissed, saveDismissed, splitDismissed, warningKey } from "../lib/dismissed-warnings.ts";

const A = { message: "folder differs", source: "posts/a/post.md", fix: "rename it" };
const B = { message: "blank left", source: "pages/privacy.md" };

test("splits warnings into shown and dismissed by source and message", () => {
  const { shown, hidden } = splitDismissed([A, B], new Set([warningKey(A)]));
  assert.deepEqual(shown, [B]);
  assert.deepEqual(hidden, [A]);
});

test("a warning whose text changes shows again; the same text in another file is separate", () => {
  const dismissed = new Set([warningKey(A)]);
  assert.equal(splitDismissed([{ ...A, message: "folder differs (again)" }], dismissed).shown.length, 1);
  assert.equal(splitDismissed([{ ...A, source: "posts/b/post.md" }], dismissed).shown.length, 1);
});

test("the dismissed set round-trips through storage and survives bad data", () => {
  const store = new Map<string, string>();
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  saveDismissed(new Set([warningKey(A), warningKey(B)]), storage);
  assert.deepEqual([...loadDismissed(storage)].sort(), [warningKey(A), warningKey(B)].sort());
  store.set("studio:dismissed-warnings", "not json");
  assert.equal(loadDismissed(storage).size, 0);
  store.set("studio:dismissed-warnings", '{"a":1}');
  assert.equal(loadDismissed(storage).size, 0);
});
