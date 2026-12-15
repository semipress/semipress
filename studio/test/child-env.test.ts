import { test } from "node:test";
import assert from "node:assert/strict";
import { childEnv } from "../lib/child-env.ts";
import { claudeArgs } from "../lib/claude.ts";

test("child processes don't inherit the database or mail secrets", () => {
  const env = childEnv({
    PATH: "/usr/bin",
    HOME: "/home/w",
    SSH_AUTH_SOCK: "/tmp/agent",
    GIT_TERMINAL_PROMPT: "1",
    ANTHROPIC_API_KEY: "sk-ant-1",
    CLAUDE_CONFIG_DIR: "/home/w/.claude",
    SUPABASE_URL: "https://x.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "svc",
    SUPABASE_DB_URL: "postgres://u:p@h/db",
    DATABASE_URL: "postgres://u:p@h/db",
    STUDIO_TOKEN: "tok",
    RESEND_API_KEY: "re_1",
    HELLO_API_KEY: "ext-secret",
    STRIPE_SECRET_KEY: "sk_live",
    DB_PASSWORD: "pw",
  });
  assert.deepEqual(Object.keys(env).sort(), ["ANTHROPIC_API_KEY", "CLAUDE_CONFIG_DIR", "GIT_TERMINAL_PROMPT", "HOME", "PATH", "SSH_AUTH_SOCK"]);
});

test("claude is asked for no tools, no MCP servers and, when it supports it, safe mode", () => {
  const base = claudeArgs("the prompt", { type: "object" }, false);
  assert.equal(base[base.indexOf("--tools") + 1], "");
  assert.ok(base.includes("--strict-mcp-config"));
  assert.equal(base[base.indexOf("--mcp-config") + 1], '{"mcpServers":{}}');
  assert.ok(!base.includes("--safe-mode"));
  assert.ok(claudeArgs("the prompt", { type: "object" }, true).includes("--safe-mode"));
  assert.equal(base[base.indexOf("-p") + 1], "the prompt");
});
