-- Host data needs password AND a 6-digit PIN, checked by the database.
create table private.admin_pins (
  user_id uuid primary key references public.admins (user_id) on delete cascade,
  pin_hash text not null,
  failed int not null default 0,
  locked_until timestamptz
);
create table private.unlocked_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);
alter table private.admin_pins enable row level security;
alter table private.unlocked_sessions enable row level security;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins a
    join private.unlocked_sessions s on s.user_id = a.user_id
    where a.user_id = (select auth.uid())
      and s.session_id = ((select auth.jwt()) ->> 'session_id')::uuid
      and s.expires_at > now()
  )
$$;

create function public.pin_status() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when not exists (select 1 from public.admins where user_id = auth.uid()) then 'not_host'
    when private.is_admin() then 'unlocked'
    when exists (select 1 from private.admin_pins where user_id = auth.uid()) then 'locked'
    else 'no_pin'
  end
$$;

create function public.set_pin(pin text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then return 'not_host'; end if;
  if pin is null or pin !~ '^[0-9]{6}$' or pin ~ '^(.)\1{5}$' or pin in ('123456', '654321') then return 'weak'; end if;
  insert into private.admin_pins (user_id, pin_hash)
  values (auth.uid(), extensions.crypt(pin, extensions.gen_salt('bf', 10)))
  on conflict (user_id) do nothing;
  if not found then return 'exists'; end if;
  return 'ok';
end $$;

-- Returns a word instead of raising, so the failed-try counter is saved.
create function public.unlock(pin text) returns text
language plpgsql security definer set search_path = '' as $$
declare rec private.admin_pins; sid uuid := (auth.jwt() ->> 'session_id')::uuid;
begin
  select * into rec from private.admin_pins where user_id = auth.uid() for update;
  if not found or sid is null then return 'wrong'; end if;
  if rec.locked_until > now() then return 'wait'; end if;
  if pin is null or extensions.crypt(pin, rec.pin_hash) <> rec.pin_hash then
    update private.admin_pins
      set failed = case when failed >= 4 then 0 else failed + 1 end,
          locked_until = case when failed >= 4 then now() + interval '15 minutes' else null end
      where user_id = auth.uid();
    return case when rec.failed >= 4 then 'wait' else 'wrong' end;
  end if;
  update private.admin_pins set failed = 0, locked_until = null where user_id = auth.uid();
  delete from private.unlocked_sessions where expires_at < now();
  insert into private.unlocked_sessions values (sid, auth.uid(), now() + interval '8 hours')
  on conflict (session_id) do update set user_id = excluded.user_id, expires_at = excluded.expires_at;
  return 'ok';
end $$;

create function public.lock_session() returns void
language sql security definer set search_path = '' as $$
  delete from private.unlocked_sessions where user_id = auth.uid()
    and session_id = (auth.jwt() ->> 'session_id')::uuid
$$;

revoke all on function public.pin_status(), public.set_pin(text), public.unlock(text), public.lock_session() from public, anon;
grant execute on function public.pin_status(), public.set_pin(text), public.unlock(text), public.lock_session() to authenticated;
