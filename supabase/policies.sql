-- Snapshot of the live Row Level Security setup in Supabase.
--
-- This is a READ-ONLY REFERENCE, not a migration. Running it will not change
-- the database, and it goes stale whenever a policy is edited in the
-- dashboard. Taken 2026-12-03 from pg_policies.
--
-- To refresh it, run this in the Supabase SQL Editor and replace the policies
-- below with the output:
--
--   select string_agg(format(
--     'create policy %I on %I.%I as %s for %s to %s%s%s;',
--     policyname, schemaname, tablename, permissive, cmd,
--     array_to_string(roles, ', '),
--     coalesce(E'\n  using (' || qual || ')', ''),
--     coalesce(E'\n  with check (' || with_check || ')', '')
--   ), E'\n\n' order by schemaname, tablename, policyname)
--   from pg_policies
--   where schemaname in ('public', 'storage');
--
-- Every admin check below calls private.is_admin(), defined further down.
--
-- How policies combine: PERMISSIVE policies for the same command are ORed
-- (passing any one is enough), and RESTRICTIVE policies are ANDed on top
-- (every one must pass). No table has a DELETE policy, so nobody can delete
-- rows through the API.
--
-- Known problems (see the RLS review on branch tanay/midpoint-admin-dash):
--   * survey_items: "Authenticated can select survey items" is using (true),
--     which overrides survey_items_select_owner_or_admin, so every user can
--     read every survey's pins. Its insert and update rules are also true.
--   * sites: any user can update any trail.
--   * surveys: owners can set any status or reviewer field on their own
--     survey, and can edit it after submitting.
--   * trail_sessions: insert doesn't check the survey_id it links to.


-- RLS is enabled on every table below (seen in the dashboard).


-- ---------------------------------------------------------------------------
-- private.is_admin()
-- True when the logged-in user's profile has role 'admin'. It's SECURITY
-- DEFINER, so it reads profiles without going through profiles' own RLS.
-- That stops policies on profiles that call it from looping back into
-- themselves. The empty search_path means every table name inside it has to
-- include its schema. Refresh with:
--   select pg_get_functiondef('private.is_admin'::regproc);
-- ---------------------------------------------------------------------------

create or replace function private.is_admin()
  returns boolean
  language sql
  stable security definer
  set search_path to ''
as $function$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$function$;


-- ---------------------------------------------------------------------------
-- photos
-- The EXISTS checks run with the caller's own RLS on surveys, so they pass
-- only for the survey's owner or an admin.
-- ---------------------------------------------------------------------------

create policy "Authenticated can insert photos" on public.photos
  as permissive for insert to authenticated
  with check (exists (
    select 1 from surveys s
    where s.id = photos.survey_id
  ));

create policy photos_select_owner_or_admin on public.photos
  as permissive for select to authenticated
  using (exists (
    select 1 from surveys s
    where s.id = photos.survey_id
  ));

create policy "Authenticated can update photos" on public.photos
  as permissive for update to authenticated
  using (exists (
    select 1 from surveys s
    where s.id = photos.survey_id
  ))
  with check (exists (
    select 1 from surveys s
    where s.id = photos.survey_id
  ));


-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create policy profiles_owner_guard on public.profiles
  as restrictive for all to authenticated
  using (
    ((select auth.uid()) = id) or (select private.is_admin())
  )
  with check (
    ((select auth.uid()) = id) and (length(trim(both from name)) > 0)
  );

create policy profiles_phone_guard on public.profiles
  as restrictive for all to authenticated
  using (true)
  with check (
    (phone_number is not null)
    and (phone_number ~ '^\+[1-9][0-9]{6,14}$'::text)
  );

create policy profiles_insert_own on public.profiles
  as permissive for insert to authenticated
  with check (
    ((select auth.uid()) = id)
    and (role = 'surveyor'::role)
    and (email = (select (auth.jwt() ->> 'email'::text)))
    and (length(trim(both from name)) > 0)
  );

create policy profiles_select_admin on public.profiles
  as permissive for select to authenticated
  using ((select private.is_admin()));

create policy profiles_select_own on public.profiles
  as permissive for select to authenticated
  using ((select auth.uid()) = id);

-- Users can't change their own role: it must stay 'admin' for admins and
-- 'surveyor' for everyone else.
create policy profiles_update_own on public.profiles
  as permissive for update to authenticated
  using ((select auth.uid()) = id)
  with check (
    ((select auth.uid()) = id)
    and (length(trim(both from name)) > 0)
    and (role = case
      when (select private.is_admin()) then 'admin'::role
      else 'surveyor'::role
    end)
  );


-- ---------------------------------------------------------------------------
-- sites (shown to users as "trails")
-- ---------------------------------------------------------------------------

create policy "Authenticated can insert sites" on public.sites
  as permissive for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "Authenticated can select sites" on public.sites
  as permissive for select to authenticated
  using (true);

create policy "Authenticated can update sites" on public.sites
  as permissive for update to authenticated
  using (true)
  with check (true);


-- ---------------------------------------------------------------------------
-- survey_items (pins)
-- ---------------------------------------------------------------------------

create policy "Authenticated can insert survey items" on public.survey_items
  as permissive for insert to authenticated
  with check (true);

create policy "Authenticated can select survey items" on public.survey_items
  as permissive for select to authenticated
  using (true);

create policy survey_items_select_owner_or_admin on public.survey_items
  as permissive for select to authenticated
  using (exists (
    select 1 from surveys s
    where s.id = survey_items.survey_id
  ));

create policy "Authenticated can update survey items" on public.survey_items
  as permissive for update to authenticated
  using (true)
  with check (true);


-- ---------------------------------------------------------------------------
-- surveys
-- ---------------------------------------------------------------------------

create policy "Authenticated can insert surveys" on public.surveys
  as permissive for insert to authenticated
  with check (
    (surveyor_id = (select auth.uid())) or (select private.is_admin())
  );

create policy surveys_select_owner_or_admin on public.surveys
  as permissive for select to authenticated
  using (
    (surveyor_id = (select auth.uid())) or (select private.is_admin())
  );

create policy "Authenticated can update surveys" on public.surveys
  as permissive for update to authenticated
  using (
    (surveyor_id = (select auth.uid())) or (select private.is_admin())
  )
  with check (
    (surveyor_id = (select auth.uid())) or (select private.is_admin())
  );


-- ---------------------------------------------------------------------------
-- trail_sessions (recorded GPS tracks)
-- ---------------------------------------------------------------------------

create policy "Authenticated can insert trail sessions" on public.trail_sessions
  as permissive for insert to authenticated
  with check (recorded_by = (select auth.uid()));

create policy trail_sessions_select_owner_or_admin on public.trail_sessions
  as permissive for select to authenticated
  using (
    (recorded_by = (select auth.uid())) or (select private.is_admin())
  );


-- ---------------------------------------------------------------------------
-- storage.objects
-- Buckets: photos (private), trail-tracks (private). Files are read through
-- short-lived signed URLs. There are no UPDATE or DELETE policies, so
-- uploaded files can't be overwritten or removed.
--
-- The role each storage policy applies to wasn't in the export these were
-- copied from. "authenticated" below is assumed from the policy names;
-- confirm it on the next refresh.
-- ---------------------------------------------------------------------------

create policy "Authenticated can upload trail tracks" on storage.objects
  as permissive for insert to authenticated
  with check (bucket_id = 'trail-tracks'::text);

create policy "Logged-in users can upload photos" on storage.objects
  as permissive for insert to authenticated
  with check (bucket_id = 'photos'::text);

-- Only the uploader or an admin, and only once the photos row marks the
-- file as uploaded
create policy photos_read_linked_survey on storage.objects
  as permissive for select to authenticated
  using (
    (bucket_id = 'photos'::text)
    and ((select private.is_admin()) or (owner_id = ((select auth.uid()))::text))
    and (exists (
      select 1 from photos p
      where p.storage_path = objects.name and p.uploaded
    ))
  );

create policy trail_tracks_read_linked_session on storage.objects
  as permissive for select to authenticated
  using (
    (bucket_id = 'trail-tracks'::text)
    and ((select private.is_admin()) or (owner_id = ((select auth.uid()))::text))
    and (exists (
      select 1 from trail_sessions t
      where t.storage_path = objects.name
    ))
  );
