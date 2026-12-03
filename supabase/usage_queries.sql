-- Questions to ask the usage data. Run in Supabase: SQL Editor.

-- Visits and sessions per day
select date_trunc('day', created_at)::date as day,
       count(*) filter (where event = 'page_view') as page_views,
       count(distinct session_id)                  as sessions
from events
group by 1
order by 1 desc;

-- Which parts of the page people use
select event, count(*) as times, count(distinct session_id) as sessions
from events
group by event
order by times desc;

-- Which metric and filters people pick
select event, props->>'metric' as metric, props->>'dim' as filter, count(*) as times
from events
where event in ('metric_select', 'filter_set')
group by 1, 2, 3
order by times desc;

-- SQL editor: how often queries fail, and how long they take
select props->>'source' as data, (props->>'ok')::boolean as ok,
       count(*) as runs,
       percentile_cont(0.5) within group (order by (props->>'ms')::numeric) as median_ms
from events
where event = 'sql_run'
group by 1, 2;

-- Example queries people load
select props->>'title' as example, count(*) as times
from events
where event = 'example_load'
group by 1
order by times desc;

-- Uploaded files: type, size and which fields people map (no contents are stored)
select props->>'ext' as ext, props->>'rows_bucket' as rows, props->>'encoding' as encoding, count(*) as files
from events
where event = 'file_loaded'
group by 1, 2, 3
order by files desc;

select field, count(*) as dashboards
from events, jsonb_array_elements_text(props->'fields') as field
where event = 'dashboard_built'
group by field
order by dashboards desc;

-- Where file reading goes wrong
select props->>'kind' as error, count(*) as times
from events
where event = 'file_error'
group by 1
order by times desc;
