import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAudience } from "../src/sync/audience.ts";
import { getSchema } from "../src/schema.ts";
import { ValidationError } from "../src/errors.ts";

const isValidation = (pattern: RegExp) => (err: Error) => err instanceof ValidationError && pattern.test(err.message);

test("a post with no audience, or everyone, is public", () => {
  assert.equal(checkAudience({ status: "published" }, "posts/a/post.md"), "everyone");
  assert.equal(checkAudience({ status: "published", audience: "everyone" }, "posts/a/post.md"), "everyone");
});

test("a paid post is accepted while it's a draft or scheduled", () => {
  assert.equal(checkAudience({ audience: "paid" }, "posts/a/post.md"), "paid");
  assert.equal(checkAudience({ status: "draft", audience: "paid" }, "posts/a/post.md"), "paid");
  assert.equal(checkAudience({ status: "scheduled", audience: "paid" }, "posts/a/post.md"), "paid");
});

test("a paid post can't be published: it would give it away", () => {
  assert.throws(
    () => checkAudience({ status: "published", audience: "paid" }, "posts/a/post.md"),
    isValidation(/posts\/a\/post\.md.*paid-only.*can't restrict a post to paying readers.*status.*draft/s),
  );
});

test("an unknown audience is refused with the allowed values", () => {
  assert.throws(() => checkAudience({ audience: "members" }, "posts/a/post.md"), isValidation(/"audience".*everyone.*paid/s));
  assert.throws(() => checkAudience({ audience: 3 }, "posts/a/post.md"), isValidation(/"audience"/));
});

test("the schema lists audience, saying publishing refuses a paid post", () => {
  const field = getSchema().post.frontmatter.find((f) => f.name === "audience");
  assert.ok(field, "audience is in the schema");
  assert.equal(field!.required, false);
  assert.match(field!.notes ?? "", /everyone \| paid|refus/i);
  assert.ok(field!.label && field!.description);
});
