import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { assertLocal, signJwt } from "../stack.mjs";
import { startStorageStub } from "../storage-stub.mjs";

test("the stack only runs against a Postgres on this computer", () => {
  for (const ok of ["postgres://postgres:pw@127.0.0.1:5432/postgres", "postgres://u@localhost/postgres", "postgres://u@[::1]:5432/x"]) {
    assert.doesNotThrow(() => assertLocal(ok), ok);
  }
  for (const bad of [
    "postgres://postgres:pw@db.abcdefgh.supabase.co:5432/postgres",
    "postgres://u:p@aws-0-eu-west-1.pooler.supabase.com:5432/postgres",
    "postgres://u@10.0.0.5/postgres",
    "postgres://u@127.0.0.1.evil.example/postgres",
    "not a url",
  ]) {
    assert.throws(() => assertLocal(bad), /Refusing|valid URL/, bad);
  }
});

test("a signed token has the right role and verifies with the secret", () => {
  const token = signJwt({ role: "anon" }, "s3cret");
  const [head, body, sig] = token.split(".");
  assert.equal(JSON.parse(Buffer.from(body, "base64url")).role, "anon");
  assert.equal(JSON.parse(Buffer.from(head, "base64url")).alg, "HS256");
  assert.equal(sig, crypto.createHmac("sha256", "s3cret").update(`${head}.${body}`).digest("base64url"));
});

test("the storage stub stores an upload and serves it at its public address", async () => {
  const stub = await startStorageStub();
  try {
    const base = `http://127.0.0.1:${stub.port}/storage/v1/object`;
    const up = await fetch(`${base}/diagrams/topic/x.png`, { method: "POST", headers: { "content-type": "image/png", "x-upsert": "true" }, body: Buffer.from([1, 2, 3]) });
    assert.equal(up.status, 200);
    const got = await fetch(`${base}/public/diagrams/topic/x.png`);
    assert.equal(got.status, 200);
    assert.equal(got.headers.get("content-type"), "image/png");
    assert.deepEqual([...Buffer.from(await got.arrayBuffer())], [1, 2, 3]);
    assert.equal((await fetch(`${base}/public/diagrams/topic/missing.png`)).status, 404);
    // Without x-upsert an existing object is refused, like Supabase does.
    const again = await fetch(`${base}/diagrams/topic/x.png`, { method: "POST", headers: { "content-type": "image/png" }, body: Buffer.from([9]) });
    assert.equal(again.status, 409);
  } finally {
    await stub.close();
  }
});

test("the storage stub reads a file sent as multipart form data", async () => {
  const stub = await startStorageStub();
  try {
    const form = new FormData();
    form.append("", new Blob([Buffer.from("hello")], { type: "text/plain" }), "a.txt");
    const up = await fetch(`http://127.0.0.1:${stub.port}/storage/v1/object/site-assets/a.txt`, { method: "POST", headers: { "x-upsert": "true" }, body: form });
    assert.equal(up.status, 200);
    const got = await fetch(`http://127.0.0.1:${stub.port}/storage/v1/object/public/site-assets/a.txt`);
    assert.equal(await got.text(), "hello");
  } finally {
    await stub.close();
  }
});
