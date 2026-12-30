"use client";

import { Tooltip } from "@/components/Tooltip";
import { useSiteAddress } from "@/components/useSiteAddress";

const LINK = "rounded-md px-2 py-1 text-sm text-muted transition-colors hover:bg-ink/[0.05] hover:text-ink";

// Opens the live site in a new tab. The address is "Site address" in the Site
// tab; without one, the button takes you there instead.
export function ViewSite() {
  const address = useSiteAddress();

  if (address === undefined) return null;
  if (address) {
    return (
      <Tooltip text="Opens your live site in a new tab. It shows your last Update site, which can take about 5 minutes to appear.">
        <a href={address} target="_blank" rel="noopener noreferrer" className={LINK}>
          View site ↗
        </a>
      </Tooltip>
    );
  }
  return (
    <Tooltip text="Add your site's address under Site, then you can open the live site from here.">
      <a href="/site" className={LINK}>
        View site
      </a>
    </Tooltip>
  );
}
