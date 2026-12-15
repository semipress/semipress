// Put Cloudflare's edge cache in front of the site, so a page that was just shown to
// someone is served again for 5 minutes without rendering it again. This matches the
// site's own "refresh every 5 minutes" setting (revalidate = 300), and it matters on
// Cloudflare's free plan, where rendering a page costs more processor time than the plan
// allows for some long posts. Copied into web/ at deploy time (see README.md).
import worker from "./.open-next/worker.js";
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const SECONDS = 300;
const CACHEABLE = /text\/html|application\/(xml|rss)|text\/(plain|xml|markdown)/;

export default {
  async fetch(request, env, ctx) {
    // Only anonymous reads are cached; anything with a cookie goes straight to the site.
    if (request.method !== "GET" || request.headers.has("cookie")) return worker.fetch(request, env, ctx);

    const cache = caches.default;
    const hit = await cache.match(request);
    if (hit) {
      const res = new Response(hit.body, hit);
      res.headers.set("x-semipress-cache", "HIT");
      return res;
    }

    const res = await worker.fetch(request, env, ctx);
    if (res.status === 200 && CACHEABLE.test(res.headers.get("content-type") || "") && !res.headers.has("set-cookie")) {
      const copy = new Response(res.clone().body, res);
      copy.headers.set("cache-control", `public, max-age=${SECONDS}`);
      ctx.waitUntil(cache.put(request, copy));
    }
    const out = new Response(res.body, res);
    out.headers.set("x-semipress-cache", "MISS");
    return out;
  },
};
