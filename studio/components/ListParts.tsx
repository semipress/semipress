import Link from "next/link";
import type { ReactNode } from "react";
import { Loading } from "./Loading";

// The pieces the Posts, Pages and Series lists share, so they look alike.

export function ListHeader({ title, count, noun, action }: { title: string; count: number | null; noun: [string, string]; action: ReactNode }) {
  return (
    <div className="mb-8 flex items-end justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {count !== null && count > 0 && <p className="mt-1 text-sm text-muted">{`${count} ${count === 1 ? noun[0] : noun[1]}`}</p>}
      </div>
      {action}
    </div>
  );
}

export const NEW_BUTTON = "rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-accent/90";

export function ListGroupHeading({ id, label, count }: { id: string; label: string; count: number }) {
  return (
    <h2 id={id} className="mb-2 flex items-baseline gap-2 border-b border-ink/10 pb-2 text-xs font-semibold uppercase tracking-wider text-muted">
      {label}
      <span className="font-normal tabular-nums">{count}</span>
    </h2>
  );
}

// One item: its title in the publication's heading font, a line of details
// under it, something on the right (when it was edited, how many posts), and
// a detail that shows on hover (its address). `action` is a link or button
// beside the row (not inside it, since a link can't hold a link): pass null
// for a row with none, so every row keeps the same layout.
export function ListRow({
  href,
  title,
  badge,
  details,
  hover,
  aside,
  action,
  error,
}: {
  href: string;
  title: string;
  badge?: string;
  details?: ReactNode;
  hover?: string;
  aside?: ReactNode;
  action?: ReactNode;
  error?: string;
}) {
  return (
    <li className="group/row -mx-3 flex items-center">
      <Link
        href={href}
        className="group flex min-w-0 flex-1 items-baseline justify-between gap-6 rounded-lg px-3 py-3.5 transition-colors hover:bg-ink/[0.035]"
      >
        <div className="min-w-0">
          <div className="font-serif text-[19px] font-semibold leading-snug text-ink">
            {title}
            {badge && (
              <span className="ml-2 rounded border border-ink/25 px-1.5 py-px align-middle font-sans text-[11px] font-medium uppercase tracking-wide text-muted">{badge}</span>
            )}
          </div>
          {(details || hover) && (
            // One line: the details and the hover address shorten (…) rather
            // than wrap, so every row is the same height.
            <div className="mt-1 flex min-w-0 items-baseline gap-x-3 whitespace-nowrap text-[13px] text-muted">
              {details && <span className="min-w-0 truncate">{details}</span>}
              {hover && <span className="hidden min-w-0 truncate font-mono text-xs group-hover:inline">{hover}</span>}
            </div>
          )}
          {error && <div className="mt-1 text-xs text-red-700">{error}</div>}
        </div>
        {aside && <div className="shrink-0 text-[13px] text-muted">{aside}</div>}
      </Link>
      {action !== undefined && (
        // Shown on hover or keyboard focus, so the list stays quiet.
        <div className="w-28 shrink-0 pl-2 text-right text-[13px] opacity-0 transition-opacity focus-within:opacity-100 group-hover/row:opacity-100">{action}</div>
      )}
    </li>
  );
}

export function ListState({ error, loading, empty }: { error: string | null; loading: boolean; empty: string | null }) {
  if (error)
    return (
      <p role="alert" className="text-sm text-red-700">
        {error}
      </p>
    );
  if (loading) return <Loading />;
  return empty ? <p className="text-sm text-muted">{empty}</p> : null;
}
