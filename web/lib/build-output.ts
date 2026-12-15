// How the site is built, chosen by one setting so hosts don't need a code fork.
//
// Unset (the default): the normal Next.js build, which is what Vercel expects.
// SEMIPRESS_OUTPUT=standalone: a self-contained build that any host running
// Node (Railway, Render, Fly, your own server) can start with
// `node web/.next/standalone/web/server.js`. See deploy/README.md.
export function outputMode(env: Record<string, string | undefined> = process.env): "standalone" | undefined {
  const value = env.SEMIPRESS_OUTPUT;
  if (!value) return undefined;
  if (value === "standalone") return "standalone";
  throw new Error(`SEMIPRESS_OUTPUT must be "standalone" or left unset (got "${value}"). See deploy/README.md.`);
}
