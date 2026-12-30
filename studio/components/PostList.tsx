"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { relativeTime } from "@/lib/relative-time";
import { NewPostDialog } from "./NewPostDialog";
import { useSiteAddress } from "./useSiteAddress";
import { postAddress } from "@/lib/site-form";
import { ListGroupHeading, ListHeader, ListRow, ListState, NEW_BUTTON } from "./ListParts";

type PostSummary = {
  folder: string;
  title: string;
  slug: string;
  status: string;
  audience?: "everyone" | "paid";
  series: string | null;
  seriesTitle: string | null;
  seriesOrder: number | null;
  updatedAt: string;
  error?: string;
};

// Grouped by status, drafts first since that's where the work is. A group
// other than Drafts and Published shows only when it has posts.
const GROUPS = [
  { status: "invalid", label: "Can't be read", alwaysShow: false },
  { status: "draft", label: "Drafts", alwaysShow: true },
  { status: "scheduled", label: "Scheduled", alwaysShow: false },
  { status: "published", label: "Published", alwaysShow: true },
] as const;

const groupOf = (status: string) => (GROUPS.some((g) => g.status === status) ? status : "draft");

function PostRow({ post, partsInSeries, siteAddress }: { post: PostSummary; partsInSeries: number; siteAddress: string | null | undefined }) {
  const live = post.status === "published" ? postAddress(siteAddress, post.slug) : null;
  const seriesLine = post.seriesTitle
    ? post.seriesOrder !== null
      ? `Part ${post.seriesOrder} of ${partsInSeries} · ${post.seriesTitle}`
      : post.seriesTitle
    : null;
  return (
    <ListRow
      href={`/posts/${post.folder}`}
      title={post.title}
      badge={post.audience === "paid" ? "Paid" : undefined}
      details={seriesLine && <span>{seriesLine}</span>}
      hover={post.slug ? `/p/${post.slug}` : undefined}
      error={post.error}
      action={
        live ? (
          <a
            href={live}
            target="_blank"
            rel="noopener noreferrer"
            title="Opens this post on your live site. A new or changed post appears there after Update site, within about 5 minutes."
            className="text-accent hover:underline"
          >
            View on site ↗
          </a>
        ) : null
      }
      aside={
        <time dateTime={post.updatedAt} title={`Edited ${new Date(post.updatedAt).toLocaleString()}`}>
          {relativeTime(post.updatedAt)}
        </time>
      }
    />
  );
}

export function PostList() {
  const [posts, setPosts] = useState<PostSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const siteAddress = useSiteAddress();

  useEffect(() => {
    api<{ posts: PostSummary[] }>("/api/posts")
      .then((r) => setPosts(r.posts))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <ListHeader
        title="Posts"
        count={posts?.length ?? null}
        noun={["post", "posts"]}
        action={
          <button onClick={() => setCreating(true)} className={NEW_BUTTON}>
            New post
          </button>
        }
      />
      <ListState error={error} loading={posts === null} empty={posts?.length === 0 ? "No posts yet. Choose New post to start one." : null} />
      {posts && posts.length > 0 && (
        <div className="space-y-10">
          {GROUPS.map((group) => {
            const items = posts.filter((p) => groupOf(p.status) === group.status);
            if (!items.length && !group.alwaysShow) return null;
            return (
              <section key={group.status} aria-labelledby={`group-${group.status}`}>
                <ListGroupHeading id={`group-${group.status}`} label={group.label} count={items.length} />
                {items.length ? (
                  <ul>
                    {items.map((p) => (
                      <PostRow key={p.folder} post={p} partsInSeries={posts.filter((o) => o.series === p.series).length} siteAddress={siteAddress} />
                    ))}
                  </ul>
                ) : (
                  <p className="py-3 text-sm text-muted">{group.status === "draft" ? "No drafts. Choose New post to start one." : "Nothing published yet."}</p>
                )}
              </section>
            );
          })}
        </div>
      )}
      {creating && <NewPostDialog onClose={() => setCreating(false)} />}
    </section>
  );
}
