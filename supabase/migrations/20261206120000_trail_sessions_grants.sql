-- Let signed-in app users upload and read recorded routes.
--
-- Uploading a route failed with "permission denied for table
-- trail_sessions": the authenticated role had no table privileges on it
-- (the same problem 20261204130000 fixed for service_role). Without them
-- Postgres refuses the query before RLS is even checked.
--
-- Only what the app does: insert a route (uploadTrailSession) and read
-- routes (the review screen and the admin dashboard). RLS still decides
-- which rows: insert only as yourself, read your own or, for admins, all.
-- No update or delete, matching the policies (there are none for those).
--
-- Safe to run twice.

grant usage on schema public to authenticated;
grant select, insert on public.trail_sessions to authenticated;
