-- Survey answers now use accessca.org's own field names and values, so a
-- survey can be sent to the website (POST /wp-json/borp/v1/surveys) without
-- translating anything. Each answer column is named exactly like the website
-- field it fills. Option ids come from the website's GET /borp/v1/lookups.
--
-- Website codes for yes/no style answers:
--   1 yes, -1 no, 0 N/A or unknown, 2 limited, 3 partial (parking only)
--
-- WARNING: this deletes every survey, and with them every survey_items,
-- photos and trail_sessions row (TRUNCATE ... CASCADE). Files already in the
-- photos and trail-tracks storage buckets are not deleted.

begin;

truncate table public.surveys cascade;

alter table public.surveys
  -- old answer columns (app's own wording)
  drop column site_type,
  drop column region,
  drop column accessible_parking_spaces,
  drop column van_accessible,
  drop column parking_surface,
  drop column parking_level,
  drop column activities,
  drop column dog_policy,
  drop column accessible_facilities,
  drop column accessible_visitor_center,
  drop column visitor_center_notes,
  drop column accessible_restroom,
  drop column restroom_type,
  drop column trail_length_m,
  drop column trail_width_m,
  drop column trail_surface,

  -- site
  add column site_type_ids integer[],
  add column region_ids integer[],
  add column street text check (char_length(street) <= 128),
  add column zip text check (char_length(zip) <= 15),
  add column access_parking smallint check (access_parking in (1, -1, 0, 2, 3)),
  add column van_park smallint check (van_park in (1, -1, 0)),
  add column level_park smallint check (level_park in (1, -1, 0)),
  add column park_surface_ids integer[],
  add column parking_notes text,
  add column activity_ids integer[],
  add column dog_id integer,
  add column dog_notes text,
  add column facility_ids integer[],
  add column access_vis_center smallint check (access_vis_center in (1, -1, 0)),
  add column center_notes text,
  add column access_picnic smallint check (access_picnic in (1, -1, 2, 0)),
  add column pic_firm_travel smallint check (pic_firm_travel in (1, -1, 0)),
  add column pic_firm_surface smallint check (pic_firm_surface in (1, -1, 0)),
  add column pic_knee_clearance smallint check (pic_knee_clearance in (1, -1, 0)),
  add column pic_notes text,
  add column beach_wheelchair smallint check (beach_wheelchair in (1, -1, 0)),
  add column beach_chair_notes text,
  add column access_campsites smallint check (access_campsites in (1, -1, 0)),

  -- restroom (one per survey)
  add column accessible smallint check (accessible in (1, 2, -1, 0)),
  add column rest_location text,
  add column type_ids integer[],
  add column feature_ids integer[],
  add column rest_notes text,

  -- trail (one per survey)
  add column trail_name text check (char_length(trail_name) <= 254),
  add column access_point text,
  add column trail_desc text,
  add column trail_length_id integer,
  add column trail_length text check (char_length(trail_length) <= 254),
  add column avg_width integer,
  add column width_notes text,
  add column elev_change text,
  add column avg_grade integer,
  add column grade_notes text,
  add column avg_terrain integer,
  add column terrain_notes text,
  add column obstacles text,

  -- what happened when an admin sent the survey to the website
  add column wp_review_site_id integer,  -- the website's review copy (sites.site_id)
  add column wp_status text,             -- 'review' once sent, from the website's reply
  add column wp_sent_at timestamptz,
  add column wp_error text;              -- the website's error message, if the last send failed

commit;
