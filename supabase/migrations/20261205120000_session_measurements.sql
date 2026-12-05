-- Measurements taken with the phone during a trail session.
--
-- surveys: the trail's width at the trailhead, measured when the session
-- starts. The older avg_width column is the website's width category (an
-- option id), so the measured value gets its own column.
--
-- survey_items (pins): where along the walk the pin was dropped, and the
-- optional slope and width readings taken at that spot.
--
-- The GPS route itself (length, map, elevation profile) is in trail_sessions,
-- linked by survey_id.
--
-- No policy changes: the existing surveys and survey_items policies cover
-- the new columns. Safe to run twice (each column, with its check, is only
-- added if it's missing).
--
-- Run in the Supabase SQL editor, or with `supabase db push`. Then run
-- `pnpm gen:types`.

begin;

alter table public.surveys
  add column if not exists trailhead_width_m double precision
    constraint surveys_trailhead_width_m_check
    check (trailhead_width_m > 0 and trailhead_width_m <= 30),
  add column if not exists trailhead_width_method text
    constraint surveys_trailhead_width_method_check
    check (trailhead_width_method in ('camera', 'manual'));

alter table public.survey_items
  -- Metres walked since the session started when the pin was dropped
  add column if not exists distance_m double precision
    constraint survey_items_distance_m_check
    check (distance_m >= 0),
  -- Phone laid flat on the trail: tilt along and across the direction of
  -- travel, as a percent grade (always positive)
  add column if not exists running_slope_percent double precision
    constraint survey_items_running_slope_percent_check
    check (running_slope_percent >= 0 and running_slope_percent <= 100),
  add column if not exists cross_slope_percent double precision
    constraint survey_items_cross_slope_percent_check
    check (cross_slope_percent >= 0 and cross_slope_percent <= 100),
  add column if not exists width_m double precision
    constraint survey_items_width_m_check
    check (width_m > 0 and width_m <= 30),
  add column if not exists width_method text
    constraint survey_items_width_method_check
    check (width_method in ('camera', 'manual'));

commit;
