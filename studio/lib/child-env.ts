// studio/lib/child-env.ts
// The environment for programs the Studio starts (git, claude). The Studio's own
// process holds the database address and keys, mail and extension secrets, none
// of which those programs need; a git hook or a setting that came with a
// content folder someone else made would otherwise run with them in reach.
const SECRET_NAME = /^(SUPABASE_|STUDIO_|RESEND_)|SERVICE_ROLE|DB_URL|DATABASE_URL|PASSWORD|(^|_)SECRET(_|$)|_API_KEY$/;
// Claude Code may legitimately be signed in with its own key.
const KEEP = /^(ANTHROPIC_|CLAUDE_)/;

type Env = Record<string, string | undefined>;

export function childEnv(env: Env = process.env): NodeJS.ProcessEnv {
  const out: Env = {};
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined) continue;
    if (SECRET_NAME.test(name) && !KEEP.test(name)) continue;
    out[name] = value;
  }
  return out as NodeJS.ProcessEnv;
}
