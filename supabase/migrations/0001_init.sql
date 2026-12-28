create schema if not exists private;
grant usage on schema private to authenticated;

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  email text not null check (char_length(email) <= 120 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  date date not null,
  -- Keep these ids in step with PACKAGES in shared/schedule.ts.
  package_id text not null check (package_id in ('basic', 'full', 'custom')),
  notes text not null default '' check (char_length(notes) <= 500),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'declined')),
  created_at timestamptz not null default now()
);
create unique index one_confirmed_booking_per_day on public.bookings (date) where status = 'confirmed';
create index bookings_date_idx on public.bookings (date);

create table public.blocked_dates (date date primary key);

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

create function private.today() returns date
language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Singapore')::date $$;

create function private.check_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.date < private.today() or new.date > private.today() + 360 then
      raise exception 'That date is not open for booking.';
    end if;
    if exists (select 1 from public.blocked_dates where date = new.date)
       or exists (select 1 from public.bookings where date = new.date and status = 'confirmed') then
      raise exception 'That date is no longer available.';
    end if;
    -- Simple spam limits.
    if (select count(*) from public.bookings where lower(email) = lower(new.email) and status = 'pending') >= 3 then
      raise exception 'You already have requests waiting for a reply.';
    end if;
    if (select count(*) from public.bookings where created_at > now() - interval '1 hour') >= 30 then
      raise exception 'Too many requests right now. Please try again later.';
    end if;
    new.status := 'pending';
    new.created_at := now();
  elsif new.status = 'confirmed' and exists (select 1 from public.blocked_dates where date = new.date) then
    raise exception 'That date is blocked.';
  end if;
  return new;
end $$;
create trigger check_booking before insert or update on public.bookings
  for each row execute function private.check_booking();

create function private.check_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.bookings where date = new.date and status = 'confirmed') then
    raise exception 'That date already has a confirmed booking.';
  end if;
  return new;
end $$;
create trigger check_block before insert on public.blocked_dates
  for each row execute function private.check_block();

-- Public on purpose: returns dates only, never client details.
create function public.unavailable_dates() returns setof date
language sql stable security definer set search_path = '' as $$
  select date from public.blocked_dates where date >= private.today()
  union
  select date from public.bookings where status = 'confirmed' and date >= private.today()
$$;

alter table public.admins enable row level security;
alter table public.bookings enable row level security;
alter table public.blocked_dates enable row level security;

revoke all on public.admins, public.bookings, public.blocked_dates from anon, authenticated;
grant select on public.admins to authenticated;
grant insert (id, name, email, date, package_id, notes) on public.bookings to anon, authenticated;
grant select, update (status) on public.bookings to authenticated;
grant select, insert, delete on public.blocked_dates to authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.is_admin() to authenticated;
revoke all on function public.unavailable_dates() from public;
grant execute on function public.unavailable_dates() to anon, authenticated;

create policy "see own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy "anyone can request" on public.bookings for insert to anon, authenticated with check (status = 'pending');
create policy "admin reads bookings" on public.bookings for select to authenticated using ((select private.is_admin()));
create policy "admin updates bookings" on public.bookings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin manages blocked dates" on public.blocked_dates for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
