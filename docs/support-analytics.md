# Support Interest Tracking

Run `supabase-support-analytics.sql` in the project's Supabase SQL Editor once. It creates one new table and index; it does not change cases, accounts, subscribers or payments. Without setup, public tracking fails softly and the admin panel explicitly shows setup required.

Admin > Analytics > Support interest shows support-link clicks and tip-page views for today (UTC), the last seven days, and since tracking began. It fetches small exact counts only when opened or manually refreshed; it never polls or downloads visitor rows.

Each browser has a dedicated random identifier in local storage. Only its SHA-256 hash, event type and UTC day reach this table. No account IDs, emails, card information or IP addresses are stored there. Server throttling uses a bounded in-memory hash of the deployment proxy address. Counts are pseudonymous daily-browser events, not verified humans, global unique users or successful payments. One browser returning on two days counts twice in a multi-day period. Storage clearing, multiple devices, blockers and bots can affect counts.

The normal public support links and the support page are connected. Localhost, preview hostnames, basic automation user agents and Orthodle's internal tracking-exclusion setting are excluded. The support page is counted separately from a click, so direct visits can have no click. Historical traffic cannot be reconstructed.

The table is protected by RLS with no public policies and public-role privileges revoked. Only the server service role inserts/counts. The GET endpoint requires the existing signed admin session. Public POST is same-origin, body-bounded, validated, deduplicated by a database primary key and best-effort rate limited. Hosting-level rate protection is still advisable against distributed abuse.
