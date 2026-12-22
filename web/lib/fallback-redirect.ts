import { permanentRedirect, redirect } from "next/navigation";
import { getSiteSettings } from "@/lib/site";
import { fallbackTarget, listedRedirect } from "@/lib/fallback";

// Sends the reader on when the writer's redirects list covers this address, or
// when it belongs to the previous site (see fallback.ts); returns normally when
// neither does. A temporary redirect, since
// bringing a post over later gives its address back to this site.
export async function fallbackToPreviousSite(path: string): Promise<void> {
  const settings = await getSiteSettings();
  const listed = settings ? listedRedirect(path, settings) : null;
  if (listed) permanentRedirect(listed);
  const target = settings ? fallbackTarget(path, settings) : null;
  if (target) redirect(target);
}
