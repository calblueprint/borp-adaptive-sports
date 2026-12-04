-- Restore Supabase's default table access for service_role.
--
-- service_role had no privileges on public tables (found Dec 4, 2026 when
-- the `wordpress` Edge Function got "permission denied for table profiles").
-- Server-side code that uses the service key (Edge Functions) needs these.
-- service_role bypasses RLS, but still needs table privileges.
-- The service key is never shipped in the app, so this doesn't widen what
-- app users can do.

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines in schema public to service_role;

-- Tables created later get the same access
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant all on routines to service_role;
