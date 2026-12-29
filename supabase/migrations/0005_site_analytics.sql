-- The analytics setting from site.yml: which cookieless reader-analytics tool
-- the site loads (provider, the writer's id, optionally a self-hosted script
-- address). Null means none. Additive: a site that doesn't know the column keeps
-- working, and the existing read grant on site_setting covers it.
alter table site_setting add column analytics jsonb;
