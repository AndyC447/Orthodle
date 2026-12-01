# Orthodle Deployable Template

A daily orthopaedic diagnosis game template with:
- Manually created cases
- Radiograph/image support
- Guess tracking
- Basic daily-user analytics table
- Supabase backend
- Vercel-ready Next.js frontend

## 1. Install

```bash
npm install
npm run dev
```

## 2. Create Supabase project

Create a new Supabase project, then run the SQL in:

```bash
supabase/schema.sql
```

## 3. Environment variables

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
ADMIN_PASSWORD=choose_a_password
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 4. Add cases

Go to:

```bash
/admin
```

Use your `ADMIN_PASSWORD` to add daily cases. You can paste image URLs from Supabase Storage, Cloudinary, or another public image host.

## 5. Deploy

Push to GitHub, then import the repo into Vercel. Add the same env variables in Vercel settings.

## Bandwidth-efficient stats

Before deploying the aggregate stats routes, run [supabase-stats-egress.sql](supabase-stats-egress.sql) once in the Supabase SQL Editor, after the base schema and the accounts migration. The migration adds read-only summary functions and indexes; it does not rewrite any cases, visits, guesses or subscriptions. The functions are restricted to the server's Supabase service role.

Also run [supabase-impact-refresh.sql](supabase-impact-refresh.sql) before deploying the split refresh schedule. Users, learner guesses, and archive plays share a twice-daily summary (windows start at 00:00 and 12:00 UTC). Published cases, countries, and top cities share a daily summary (00:00 UTC). The first request in a window computes its snapshot; no cron job is needed. Signed-in admins can use **Refresh activity** in the admin showcase editor to refresh activity metrics without invalidating daily counters. The public ERAS page never shows this control, including to signed-in admins. Existing open visitor tabs keep their current snapshot until their next scheduled update.

Admin login issues a signed, HttpOnly, same-site session lasting up to 12 hours. Analytics and protected admin actions reuse this session, and already-unlocked tabs automatically establish it using their existing saved login. Signing uses `ADMIN_SESSION_SECRET` when provided, otherwise the existing server-only Supabase key or configured `ADMIN_PASSWORD`; no public/default value is used to sign cookies. Rotating the configured admin password invalidates existing sessions. Deleting the login session expires the cookie. Keep `ADMIN_PASSWORD` configured in production.

If the summary functions have not been installed yet, ERAS uses a shared, server-cached compatibility report instead of failing. Admin Analytics uses that same report and returns totals only. This report uses minimal fields, paginates on the server, and is cached per half-day and Pacific reporting date. Missing functions alone activate compatibility mode for ERAS; permission and network errors are still reported rather than bypassed. Installing the migrations eliminates ERAS-triggered compatibility history transfers; the admin report still uses its shared, infrequently refreshed history snapshot.

Bandwidth safeguards: group pages no longer subscribe to every guess or reload history on each guess. Background group and admin schedule updates run no more than once every 30 minutes while visible; switching browser focus does not bypass that interval. Group leaderboard summaries share a 15-minute server cache, and malformed weekly requests cannot silently read all-time history. Saving/editing groups and cases still reloads the affected page immediately; public rankings can lag by the cache interval. Similar-case recommendations reuse the shared archive catalog. A failed compatibility scan has a shared five-minute retry window, rather than restarting a large read for every visitor.

These controls reduce unnecessary requests, not enforce a billing cap. Direct case/image traffic, personal history, manual refreshes, growth, and third-party requests still count. Check Supabase **Usage → Egress**, particularly Database/PostgREST and Storage, after deploying. Keep the Pro spend cap enabled if using Pro; do not downgrade based solely on this code audit. The database migrations above are still needed for the lowest-bandwidth summary path.

Streak badges look up only the current player's solved days, while the top ten refreshes on its own schedule. Verify ERAS and Admin → Top streaks after deploying. To evaluate a return to the Free plan, compare daily uncached egress in Supabase Usage across several representative days; the 5 GB monthly limit works out to roughly 160 MB/day in a 31-day month.

## Daily email reminders

Players can opt in under **Daily email** in the top-right menu and unsubscribe from any reminder. Manage subscriptions and send yourself a test from **Admin → Email Reminders**.

Set `RESEND_API_KEY`, `REMINDER_FROM_EMAIL` (a verified Resend sender), and a unique random `CRON_SECRET` in Vercel's production environment, in addition to the Supabase service role key and `NEXT_PUBLIC_SITE_URL`. The existing schedule in `vercel.json` runs once per day at 13:30 UTC. Vercel supplies the secret to the sending route. Signup is unavailable if the sending settings are missing.

## Notes

This template does not include user login. It tracks anonymous session IDs in localStorage.
