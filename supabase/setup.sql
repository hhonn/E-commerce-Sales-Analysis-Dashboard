-- Usage events for the Olist dashboard.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
--
-- The web page can only INSERT rows. Nobody using the public key can read, change or delete them;
-- you read them in the Supabase dashboard (or with the secret key, which never goes in the page).
-- Rows hold no file contents, column names, SQL text or anything that identifies a person.

create table if not exists public.events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  session_id  uuid        not null,          -- random per page load, not stored in the browser
  event       text        not null,
  props       jsonb       not null default '{}'::jsonb,
  constraint event_name_ok  check (event ~ '^[a-z_]{2,40}$'),
  constraint props_small    check (pg_column_size(props) <= 2000)
);

create index if not exists events_created_at_idx on public.events (created_at);
create index if not exists events_event_idx on public.events (event);

alter table public.events enable row level security;

-- Insert only, from the public (publishable / anon) key.
drop policy if exists "page can add events" on public.events;
create policy "page can add events"
  on public.events
  for insert
  to anon, authenticated
  with check (
    event in (
      'page_view', 'tab_open', 'metric_select', 'filter_set', 'sql_drawer_open',
      'sql_run', 'example_load', 'file_loaded', 'file_error', 'dashboard_built'
    )
  );

grant insert on public.events to anon, authenticated;
revoke select, update, delete on public.events from anon, authenticated;

-- Keep 12 months of events at most (run this now and then, or schedule it with pg_cron).
-- delete from public.events where created_at < now() - interval '12 months';
