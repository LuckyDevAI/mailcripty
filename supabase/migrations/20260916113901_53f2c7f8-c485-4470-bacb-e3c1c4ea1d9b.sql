create type public.org_role as enum ('org_admin', 'member');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.organizations to authenticated;
grant all on public.organizations to service_role;
alter table public.organizations enable row level security;

create table public.org_domains (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  domain text not null unique,
  status text not null default 'pending',
  dns_records jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.org_domains to authenticated;
grant all on public.org_domains to service_role;
alter table public.org_domains enable row level security;

create table public.org_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null default 'member',
  address text not null unique,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, user_id)
);
grant select, insert, update, delete on public.org_members to authenticated;
grant all on public.org_members to service_role;
alter table public.org_members enable row level security;

create or replace function public.has_org_role(_user_id uuid, _org_id uuid, _role public.org_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.org_members
    where user_id = _user_id and org_id = _org_id and role = _role and status = 'active'
  )
$$;

create or replace function public.is_org_member(_user_id uuid, _org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.org_members
    where user_id = _user_id and org_id = _org_id and status = 'active'
  )
$$;

-- organizations policies
create policy "org members can view their organization"
  on public.organizations for select to authenticated
  using (public.is_org_member(auth.uid(), id) or owner_user_id = auth.uid());
create policy "org admins can update their organization"
  on public.organizations for update to authenticated
  using (public.has_org_role(auth.uid(), id, 'org_admin') or owner_user_id = auth.uid())
  with check (public.has_org_role(auth.uid(), id, 'org_admin') or owner_user_id = auth.uid());
create policy "global admins manage organizations"
  on public.organizations for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- org_domains policies
create policy "org members can view domains"
  on public.org_domains for select to authenticated
  using (public.is_org_member(auth.uid(), org_id));
create policy "org admins manage domains"
  on public.org_domains for all to authenticated
  using (public.has_org_role(auth.uid(), org_id, 'org_admin') or public.has_role(auth.uid(), 'admin'))
  with check (public.has_org_role(auth.uid(), org_id, 'org_admin') or public.has_role(auth.uid(), 'admin'));

-- org_members policies
create policy "members can view themselves"
  on public.org_members for select to authenticated
  using (user_id = auth.uid());
create policy "org members can view colleagues"
  on public.org_members for select to authenticated
  using (public.is_org_member(auth.uid(), org_id));
create policy "org admins manage members"
  on public.org_members for all to authenticated
  using (public.has_org_role(auth.uid(), org_id, 'org_admin') or public.has_role(auth.uid(), 'admin'))
  with check (public.has_org_role(auth.uid(), org_id, 'org_admin') or public.has_role(auth.uid(), 'admin'));

create trigger organizations_updated_at before update on public.organizations for each row execute function public.set_updated_at();
create trigger org_domains_updated_at before update on public.org_domains for each row execute function public.set_updated_at();
create trigger org_members_updated_at before update on public.org_members for each row execute function public.set_updated_at();

-- alias su domini aziendali
alter table public.user_aliases add column org_domain_id uuid references public.org_domains(id) on delete cascade;

create or replace function public.validate_user_alias()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  h text;
  addr text := lower(trim(new.address));
  dom text := lower(split_part(addr, '@', 2));
  v_domain_id uuid;
begin
  if addr like '%@mailcripty.com' then
    new.org_domain_id := null;
  else
    select d.id into v_domain_id
      from public.org_domains d
      join public.org_members m on m.org_id = d.org_id
     where d.domain = dom and d.status = 'active'
       and m.user_id = new.user_id and m.status = 'active';
    if v_domain_id is null then
      raise exception 'Gli alias devono terminare con @mailcripty.com o con un dominio aziendale attivo del tuo account';
    end if;
    new.org_domain_id := v_domain_id;
  end if;

  h := split_part(addr, '@', 1);
  if h !~ '^[a-z0-9][a-z0-9._-]{2,18}[a-z0-9]$' then
    raise exception 'Prefisso alias non valido';
  end if;
  if new.org_domain_id is null and exists (select 1 from public.reserved_handles where handle = h) then
    raise exception 'Alias riservato';
  end if;
  if exists (
    select 1 from public.profiles
    where lower(mailcripty_address) = addr or lower(email) = addr
  ) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if exists (select 1 from public.org_members where lower(address) = addr and user_id <> new.user_id) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if (select count(*) from public.user_aliases where user_id = new.user_id) >= 4 then
    raise exception 'Hai gia raggiunto il massimo di 4 alias';
  end if;
  new.address := addr;
  return new;
end;
$$;

-- lookup_recipient include gli indirizzi aziendali
create or replace function public.lookup_recipient(_address text)
returns table(id uuid, email text, public_key_jwk text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  select p.id, p.email, p.public_key_jwk
  from public.profiles p
  where p.public_key_jwk is not null
    and (lower(p.email) = lower(trim(_address))
      or lower(coalesce(p.mailcripty_address, '')) = lower(trim(_address)))
  union all
  select p.id, a.address as email, p.public_key_jwk
  from public.user_aliases a
  join public.profiles p on p.id = a.user_id
  where p.public_key_jwk is not null
    and lower(a.address) = lower(trim(_address))
  union all
  select p.id, m.address as email, p.public_key_jwk
  from public.org_members m
  join public.org_domains d on d.org_id = m.org_id and d.status = 'active'
  join public.profiles p on p.id = m.user_id
  where p.public_key_jwk is not null and m.status = 'active'
    and lower(m.address) = lower(trim(_address))
  limit 1;
end;
$$;