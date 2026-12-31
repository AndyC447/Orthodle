-- Non-destructive, one-time setup for pseudonymous support interest counts.
create table if not exists public.support_analytics_events (
  event_day date not null default (now() at time zone 'utc')::date,
  event_kind text not null check (event_kind in ('click', 'view')),
  visitor_hash text not null check (visitor_hash ~ '^[0-9a-f]{64}$'),
  primary key (event_day, event_kind, visitor_hash)
);
create index if not exists support_analytics_kind_day_idx
  on public.support_analytics_events (event_kind, event_day);
alter table public.support_analytics_events enable row level security;
revoke all on table public.support_analytics_events from anon, authenticated;
grant select, insert on table public.support_analytics_events to service_role;
