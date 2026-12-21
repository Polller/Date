create table if not exists public.date_responses (
  id text primary key check (id = 'date-invitation'),
  selected_date date not null check (
    selected_date in (
      date '2026-12-26',
      date '2026-12-27',
      date '2026-12-28',
      date '2026-12-29',
      date '2026-12-30',
      date '2027-01-01',
      date '2027-01-02',
      date '2027-01-03',
      date '2027-01-04',
      date '2027-01-05'
    )
  ),
  responded_at timestamptz not null default now()
);

alter table public.date_responses enable row level security;
revoke all on table public.date_responses from anon, authenticated;
grant all on table public.date_responses to service_role;

create table if not exists public.admin_login_attempts (
  client_hash text primary key,
  failed_attempts integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz
);

alter table public.admin_login_attempts enable row level security;
revoke all on table public.admin_login_attempts from anon, authenticated;
grant all on table public.admin_login_attempts to service_role;
create index if not exists admin_login_attempts_window_idx
  on public.admin_login_attempts (window_started_at);

create or replace function public.check_admin_login(
  p_client_hash text,
  p_password_valid boolean
)
returns table (allowed boolean, locked boolean)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_attempts integer;
  current_window timestamptz;
  current_lock timestamptz;
begin
  insert into public.admin_login_attempts (client_hash)
  values (p_client_hash)
  on conflict (client_hash) do nothing;

  delete from public.admin_login_attempts
  where client_hash <> p_client_hash
    and window_started_at < now() - interval '1 day'
    and (locked_until is null or locked_until < now());

  select failed_attempts, window_started_at, locked_until
  into current_attempts, current_window, current_lock
  from public.admin_login_attempts
  where client_hash = p_client_hash
  for update;

  if current_lock is not null and current_lock > now() then
    return query select false, true;
    return;
  end if;

  if current_window < now() - interval '15 minutes' then
    current_attempts := 0;
    current_window := now();
  end if;

  if p_password_valid then
    delete from public.admin_login_attempts where client_hash = p_client_hash;
    return query select true, false;
    return;
  end if;

  current_attempts := current_attempts + 1;
  current_lock := case
    when current_attempts >= 5 then now() + interval '15 minutes'
    else null
  end;

  update public.admin_login_attempts
  set failed_attempts = current_attempts,
      window_started_at = current_window,
      locked_until = current_lock
  where client_hash = p_client_hash;

  return query select false, current_lock is not null;
end;
$function$;

revoke all on function public.check_admin_login(text, boolean) from public, anon, authenticated;
grant execute on function public.check_admin_login(text, boolean) to service_role;
