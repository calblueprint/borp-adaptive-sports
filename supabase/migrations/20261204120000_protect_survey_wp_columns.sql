-- The wp_* columns on surveys record what happened when an admin sent the
-- survey to accessca.org. Only the `wordpress` Edge Function (which uses the
-- service role) may write them; the app's own update policy would otherwise
-- let a surveyor change them on their own survey.
--
-- The SQL editor runs as postgres, so manual fixes there still work.

create or replace function private.protect_survey_wp_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.wp_review_site_id is not null or new.wp_status is not null
       or new.wp_sent_at is not null or new.wp_error is not null then
      raise exception 'wp_* columns are set by the wordpress function only';
    end if;
  elsif (new.wp_review_site_id, new.wp_status, new.wp_sent_at, new.wp_error)
        is distinct from
        (old.wp_review_site_id, old.wp_status, old.wp_sent_at, old.wp_error) then
    raise exception 'wp_* columns are set by the wordpress function only';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_survey_wp_columns on public.surveys;
create trigger protect_survey_wp_columns
  before insert or update on public.surveys
  for each row execute function private.protect_survey_wp_columns();
