// `url` comes from site.yml (`subscribe_url`): the writer's own signup page, at Substack, Beehiiv or
// another provider. The box is a plain button that opens it, rather than an email field: providers
// differ in whether their page fills in an email we pass along, so we don't ask for one and the
// site never sees a reader's email. Without a URL there is nowhere to send the reader, so nothing renders.
export function Subscribe({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <div className="mx-auto flex max-w-md justify-center">
      <a
        href={url}
        target="_blank"
        rel="noopener"
        className="shrink-0 rounded-md bg-ink px-6 py-2 text-sm font-semibold text-paper hover:bg-ink/90"
      >
        Subscribe
      </a>
    </div>
  );
}
