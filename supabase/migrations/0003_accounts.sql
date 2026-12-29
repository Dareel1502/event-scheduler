create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('client', 'organizer')),
  full_name text not null check (char_length(full_name) between 2 and 80),
  email text not null
);
create table public.organizers (
  user_id uuid primary key references public.profiles (user_id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 80),
  slug text not null unique,
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  created_at timestamptz not null default now()
);
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.organizers (user_id) on delete cascade,
  client_id uuid not null default auth.uid() references public.profiles (user_id) on delete cascade,
  client_name text not null default '',
  client_email text not null default '',
  date date not null,
  package_id text not null check (package_id in ('basic', 'full', 'custom')),
  notes text not null default '' check (char_length(notes) <= 500),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'declined')),
  created_at timestamptz not null default now()
);
create unique index one_confirmed_per_organizer_day on public.reservations (organizer_id, date) where status = 'confirmed';
create index reservations_client_idx on public.reservations (client_id);
create index reservations_organizer_idx on public.reservations (organizer_id, date);
create table public.organizer_blocks (
  organizer_id uuid not null default auth.uid() references public.organizers (user_id) on delete cascade,
  date date not null,
  primary key (organizer_id, date)
);

create function private.approved(org uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.organizers where user_id = org and status = 'approved') $$;

-- The sign-up form may only choose client or organizer. Organizers start as pending.
create function private.new_account() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := case when new.raw_user_meta_data ->> 'role' = 'organizer' then 'organizer' else 'client' end;
  person text := left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80);
  business text := left(btrim(coalesce(new.raw_user_meta_data ->> 'business_name', '')), 80);
  base text;
  candidate text;
begin
  if char_length(person) < 2 then person := 'New user'; end if;
  insert into public.profiles values (new.id, wanted, person, coalesce(new.email, ''));
  if wanted = 'organizer' then
    if char_length(business) < 2 then business := person; end if;
    base := coalesce(nullif(btrim(left(regexp_replace(lower(business), '[^a-z0-9]+', '-', 'g'), 40), '-'), ''), 'organizer');
    candidate := base;
    while exists (select 1 from public.organizers where slug = candidate) loop
      candidate := base || '-' || substr(gen_random_uuid()::text, 1, 4);
    end loop;
    insert into public.organizers (user_id, business_name, slug) values (new.id, business, candidate);
  end if;
  return new;
end $$;
create trigger slotrr_new_account after insert on auth.users
  for each row execute function private.new_account();

create function private.check_reservation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who public.profiles;
begin
  if tg_op = 'INSERT' then
    select * into who from public.profiles where user_id = auth.uid();
    if not found or who.role <> 'client' then raise exception 'Log in with a client account to book.'; end if;
    if not private.approved(new.organizer_id) then raise exception 'This organizer is not taking bookings.'; end if;
    if new.date < private.today() or new.date > private.today() + 360 then raise exception 'That date is not open for booking.'; end if;
    if exists (select 1 from public.organizer_blocks where organizer_id = new.organizer_id and date = new.date)
       or exists (select 1 from public.reservations where organizer_id = new.organizer_id and date = new.date and status = 'confirmed') then
      raise exception 'That date is no longer available.';
    end if;
    if (select count(*) from public.reservations where client_id = who.user_id and status = 'pending') >= 5 then
      raise exception 'You already have 5 requests waiting for a reply.';
    end if;
    if (select count(*) from public.reservations where client_id = who.user_id and created_at > now() - interval '1 day') >= 10 then
      raise exception 'Too many requests today. Please try again tomorrow.';
    end if;
    new.client_id := who.user_id;
    new.client_name := who.full_name;
    new.client_email := who.email;
    new.status := 'pending';
    new.created_at := now();
  elsif new.status = 'confirmed' and exists (select 1 from public.organizer_blocks where organizer_id = new.organizer_id and date = new.date) then
    raise exception 'That date is blocked.';
  end if;
  return new;
end $$;
create trigger check_reservation before insert or update on public.reservations
  for each row execute function private.check_reservation();

create function private.check_organizer_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.reservations where organizer_id = new.organizer_id and date = new.date and status = 'confirmed') then
    raise exception 'That date already has a confirmed booking.';
  end if;
  return new;
end $$;
create trigger check_organizer_block before insert on public.organizer_blocks
  for each row execute function private.check_organizer_block();

-- Public on purpose: dates only, for approved organizers.
create function public.org_unavailable(org_slug text) returns setof date
language sql stable security definer set search_path = '' as $$
  with o as (select user_id from public.organizers where slug = org_slug and status = 'approved')
  select b.date from public.organizer_blocks b join o on b.organizer_id = o.user_id where b.date >= private.today()
  union
  select r.date from public.reservations r join o on r.organizer_id = o.user_id where r.status = 'confirmed' and r.date >= private.today()
$$;

-- Platform admin (password + PIN) sees organizers only, never clients or bookings.
create function public.admin_organizers()
returns table (user_id uuid, business_name text, slug text, status text, created_at timestamptz, contact_name text, email text)
language sql stable security definer set search_path = '' as $$
  select o.user_id, o.business_name, o.slug, o.status, o.created_at, p.full_name, p.email
  from public.organizers o join public.profiles p on p.user_id = o.user_id
  where private.is_admin()
  order by o.created_at desc
$$;

create function public.admin_set_organizer(org uuid, new_status text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() or new_status not in ('approved', 'suspended', 'pending') then return false; end if;
  update public.organizers set status = new_status where user_id = org;
  return found;
end $$;

alter table public.profiles enable row level security;
alter table public.organizers enable row level security;
alter table public.reservations enable row level security;
alter table public.organizer_blocks enable row level security;

revoke all on public.profiles, public.organizers, public.reservations, public.organizer_blocks from anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.organizers to anon, authenticated;
grant select on public.reservations to authenticated;
grant insert (organizer_id, date, package_id, notes) on public.reservations to authenticated;
grant update (status) on public.reservations to authenticated;
grant select, insert, delete on public.organizer_blocks to authenticated;
grant execute on function private.approved(uuid) to authenticated;
revoke all on function public.org_unavailable(text), public.admin_organizers(), public.admin_set_organizer(uuid, text) from public, anon, authenticated;
grant execute on function public.org_unavailable(text) to anon, authenticated;
grant execute on function public.admin_organizers(), public.admin_set_organizer(uuid, text) to authenticated;

create policy "own profile" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "approved organizers are public" on public.organizers for select to anon, authenticated using (status = 'approved');
create policy "own organizer row" on public.organizers for select to authenticated using (user_id = (select auth.uid()));
create policy "client or organizer reads own reservations" on public.reservations for select to authenticated
  using (client_id = (select auth.uid()) or (organizer_id = (select auth.uid()) and private.approved(organizer_id)));
create policy "client requests" on public.reservations for insert to authenticated
  with check (client_id = (select auth.uid()) and status = 'pending');
create policy "organizer decides" on public.reservations for update to authenticated
  using (organizer_id = (select auth.uid()) and private.approved(organizer_id))
  with check (organizer_id = (select auth.uid()));
create policy "organizer manages own blocks" on public.organizer_blocks for all to authenticated
  using (organizer_id = (select auth.uid()) and private.approved(organizer_id))
  with check (organizer_id = (select auth.uid()) and private.approved(organizer_id));
