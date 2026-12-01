-- Run after supabase-stats-egress.sql. No existing records are changed.
begin;

create or replace function public.orthodle_impact_activity(excluded_ids text[])
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
  with visits as materialized (
    select session_id, (created_at at time zone 'America/Los_Angeles')::date as day
    from public.visits
    where not coalesce(session_id = any(excluded_ids), false)
  ), guesses as materialized (
    select session_id, case_id, (created_at at time zone 'America/Los_Angeles')::date as day
    from public.guesses
    where not coalesce(session_id = any(excluded_ids), false)
  ), audience as (
    select session_id, day from visits where session_id <> '' and day is not null
    union
    select session_id, day from guesses where session_id <> '' and day is not null
  )
  select jsonb_build_object(
    'usersReached', count(*),
    'uniqueUsers', count(distinct session_id),
    'combinedDailyUsers', count(*),
    'totalGuesses', (select count(*) from guesses),
    'archiveGuesses', (
      select count(distinct (g.session_id, g.case_id))
      from guesses g join public.cases c on c.id = g.case_id
      where g.session_id <> '' and c.case_date < g.day
    )
  )
  from audience;
$$;

create or replace function public.orthodle_impact_daily(excluded_ids text[])
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
  with visits as materialized (
    select session_id, geo_country, geo_city
    from public.visits
    where not coalesce(session_id = any(excluded_ids), false)
  ), city_labels as materialized (
    select geo_city, public.orthodle_city_label(geo_city) as city
    from (select distinct geo_city from visits where geo_city is not null) labels
  ), top_cities as (
    select city, count(distinct session_id) as users
    from visits join city_labels using (geo_city)
    where city is not null
    group by city
    order by users desc, city
    limit 6
  )
  select jsonb_build_object(
    'countriesReached', (select count(distinct nullif(btrim(geo_country), '')) from visits),
    'topCities', (select coalesce(jsonb_agg(city order by users desc, city), '[]'::jsonb) from top_cities),
    'caseCount', (select count(*) from public.cases)
  );
$$;

revoke execute on function public.orthodle_impact_activity(text[]) from public, anon, authenticated;
revoke execute on function public.orthodle_impact_daily(text[]) from public, anon, authenticated;
grant execute on function public.orthodle_impact_activity(text[]) to service_role;
grant execute on function public.orthodle_impact_daily(text[]) to service_role;

commit;
