-- Regole stile Gmail: i punti non contano negli indirizzi @mailcripty.com
create or replace function public.mc_canon_address(_addr text)
returns text language sql immutable set search_path = public as $$
  select case
    when lower(trim(coalesce(_addr,''))) like '%@mailcripty.com'
      then replace(lower(split_part(trim(coalesce(_addr,'')), '@', 1)), '.', '') || '@mailcripty.com'
    else lower(trim(coalesce(_addr,'')))
  end
$$;

create or replace function public.is_handle_available(_handle text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  h text := lower(trim(coalesce(_handle, '')));
  c text;
  addr text;
begin
  if h !~ '^[a-z0-9][a-z0-9.]{1,28}[a-z0-9]$' then
    return false;
  end if;
  if h ~ '\.\.' then
    return false;
  end if;
  c := replace(h, '.', '');
  addr := c || '@mailcripty.com';
  if exists (select 1 from public.reserved_handles where replace(lower(handle), '.', '') = c) then
    return false;
  end if;
  if exists (
    select 1 from public.profiles
    where public.mc_canon_address(mailcripty_address) = addr
       or public.mc_canon_address(email) = addr
  ) then
    return false;
  end if;
  if exists (select 1 from public.user_aliases where public.mc_canon_address(address) = addr) then
    return false;
  end if;
  if exists (select 1 from public.org_members where public.mc_canon_address(address) = addr) then
    return false;
  end if;
  return true;
end;
$$;

create or replace function public.lookup_recipient(_address text)
returns table(id uuid, email text, public_key_jwk text)
language plpgsql stable security definer set search_path = public as $$
declare
  a text := public.mc_canon_address(_address);
begin
  return query
  select p.id, p.email, p.public_key_jwk
  from public.profiles p
  where p.public_key_jwk is not null
    and (public.mc_canon_address(p.email) = a
      or public.mc_canon_address(coalesce(p.mailcripty_address, '')) = a)
  union all
  select p.id, al.address as email, p.public_key_jwk
  from public.user_aliases al
  join public.profiles p on p.id = al.user_id
  where p.public_key_jwk is not null
    and public.mc_canon_address(al.address) = a
  union all
  select p.id, m.address as email, p.public_key_jwk
  from public.org_members m
  join public.org_domains d on d.org_id = m.org_id and d.status = 'active'
  join public.profiles p on p.id = m.user_id
  where p.public_key_jwk is not null and m.status = 'active'
    and public.mc_canon_address(m.address) = a
  limit 1;
end;
$$;

-- Risoluzione del destinatario per la posta in entrata (punti ignorati su @mailcripty.com)
create or replace function public.resolve_inbound_recipient(_address text)
returns uuid language plpgsql stable security definer set search_path = public as $$
declare
  a text := public.mc_canon_address(_address);
  uid uuid;
begin
  select p.id into uid from public.profiles p
   where public.mc_canon_address(p.email) = a
      or public.mc_canon_address(coalesce(p.mailcripty_address, '')) = a
   limit 1;
  if uid is not null then return uid; end if;

  select al.user_id into uid from public.user_aliases al
   where public.mc_canon_address(al.address) = a limit 1;
  if uid is not null then return uid; end if;

  select m.user_id into uid
    from public.org_members m
    join public.org_domains d on d.org_id = m.org_id and d.status = 'active'
   where m.status = 'active' and public.mc_canon_address(m.address) = a
   limit 1;
  return uid;
end;
$$;

revoke execute on function public.resolve_inbound_recipient(text) from anon, authenticated;

-- Validazione alias con le nuove regole
create or replace function public.validate_user_alias()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  h text;
  addr text := lower(trim(new.address));
  dom text := lower(split_part(addr, '@', 2));
  canon text;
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
  if new.org_domain_id is null then
    if h !~ '^[a-z0-9][a-z0-9.]{1,28}[a-z0-9]$' or h ~ '\.\.' then
      raise exception 'Prefisso alias non valido';
    end if;
  else
    if h !~ '^[a-z0-9][a-z0-9._-]{1,63}[a-z0-9]$' then
      raise exception 'Prefisso alias non valido';
    end if;
  end if;

  canon := public.mc_canon_address(addr);
  if new.org_domain_id is null and exists (
    select 1 from public.reserved_handles
     where replace(lower(handle), '.', '') = replace(h, '.', '')
  ) then
    raise exception 'Alias riservato';
  end if;
  if exists (
    select 1 from public.profiles
    where public.mc_canon_address(mailcripty_address) = canon
       or public.mc_canon_address(email) = canon
  ) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if exists (
    select 1 from public.org_members
     where public.mc_canon_address(address) = canon and user_id <> new.user_id
  ) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if exists (
    select 1 from public.user_aliases
     where public.mc_canon_address(address) = canon and id <> new.id
  ) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if (select count(*) from public.user_aliases where user_id = new.user_id) >= 4
     and tg_op = 'INSERT' then
    raise exception 'Hai gia raggiunto il massimo di 4 alias';
  end if;
  new.address := addr;
  return new;
end;
$$;

create unique index if not exists profiles_canon_address_uidx
  on public.profiles (public.mc_canon_address(mailcripty_address))
  where mailcripty_address is not null;

create unique index if not exists user_aliases_canon_address_uidx
  on public.user_aliases (public.mc_canon_address(address));