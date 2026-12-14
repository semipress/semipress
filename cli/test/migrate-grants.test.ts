// cli/test/migrate-grants.test.ts
// Migration 0003: the public key may read what the site reads, and nothing else.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RUN, withDatabase } from "./database-helper.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { migrate } from "../src/migrate/run.js";

const CORE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "supabase", "migrations");

const READ = ["series", "post", "diagram", "post_diagram", "page", "site_setting", "redirect", "extension_setting"];

test("anon and authenticated can read the site's tables, and nothing more", { skip: !RUN }, async () => {
  await withDatabase(async (sql) => {
    // Roles belong to the whole server, so create them only if a Supabase-like server hasn't.
    for (const role of ["anon", "authenticated"]) {
      await sql.unsafe(`do $$ begin if not exists (select 1 from pg_roles where rolname = '${role}') then create role ${role} nologin; end if; end $$`);
    }
    await migrate(sql, [{ source: "core", dir: CORE_DIR }], {});
    for (const role of ["anon", "authenticated"]) {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role ${role}`);
        for (const table of READ) await tx.unsafe(`select 1 from ${table} limit 1`);
      });
      for (const bad of [
        "insert into series (slug, title) values ('x', 'x')",
        "update post set title = 'x'",
        "delete from page",
        "select 1 from semipress_migration",
      ]) {
        await assert.rejects(
          sql.begin(async (tx) => {
            await tx.unsafe(`set local role ${role}`);
            await tx.unsafe(bad);
          }),
          /permission denied/,
          `${role}: ${bad}`,
        );
      }
    }
  });
});
