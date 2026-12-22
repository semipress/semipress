-- The redirects list from site.yml: addresses the writer sends somewhere on
-- purpose (for example /s/:section to /series/:section). Stored as the list
-- itself; the site matches it. Additive: a site that doesn't know the column
-- keeps working, and the existing read grant on site_setting covers it.
alter table site_setting add column redirects jsonb not null default '[]'::jsonb;
