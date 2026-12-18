// cli/src/supabase/env-edit.ts
// Sets or removes a KEY=value line in the text of an .env file, leaving everything
// else (comments, other keys) as it was.
export function setEnvValue(text: string, key: string, value: string): string {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, "m");
  if (re.test(text)) return text.replace(re, () => line); // a function, so $ in the value is never special
  return text + (text === "" || text.endsWith("\n") ? "" : "\n") + line + "\n";
}

export function removeEnvKey(text: string, key: string): string {
  return text.replace(new RegExp(`^${key}=.*\\r?\\n?`, "m"), "");
}

export function readEnvValue(text: string, key: string): string | undefined {
  return text.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1]?.trim().replace(/^["']|["']$/g, "");
}
