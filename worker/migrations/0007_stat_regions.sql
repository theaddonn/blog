-- The state or province a page was opened from, beside its country: the ISO 3166-2 code without
-- the country ("WA" of US-WA, "SN" of DE-SN) and its name in English, both as Cloudflare places the
-- address. Nothing finer (no city, no postcode). Empty for views from before this, for whatever
-- only fetches (crawlers, feed readers), and wherever no region is known.
ALTER TABLE stat_hits ADD COLUMN region TEXT;
ALTER TABLE stat_hits ADD COLUMN region_name TEXT;
