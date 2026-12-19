// cli/src/sync/audience.ts
// A post's optional `audience`: omitted or "everyone" means public; "paid" marks a post
// written for paying readers (an import from Substack sets it). Semipress can't restrict
// a post to paying readers yet, so a paid post must never be published.
import { ValidationError } from "../errors.js";

export type Audience = "everyone" | "paid";

export function checkAudience(data: Record<string, unknown>, filePath: string): Audience {
  const value = data.audience;
  if (value === undefined || value === null || value === "everyone") return "everyone";
  if (value !== "paid") {
    throw new ValidationError(`${filePath}: "audience" must be "everyone" or "paid" (or left out), not ${JSON.stringify(value)}.`);
  }
  if (String(data.status ?? "draft") === "published") {
    throw new ValidationError(
      `${filePath}: this post is marked paid-only (audience: paid), and Semipress can't restrict a post to paying readers yet, so publishing it would give it away. ` +
        `Change its status back to draft, or remove the audience line if you mean to make it free.`,
    );
  }
  return "paid";
}
