// Menu and footer links come from site.yml. A link to another site (http,
// https or protocol-relative) opens in a new tab and can't use the opener.
export function isExternalHref(href: string): boolean {
  return /^(https?:)?\/\//i.test(href.trim());
}

export function linkAttrs(href: string): { target?: "_blank"; rel?: string } {
  return isExternalHref(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};
}
