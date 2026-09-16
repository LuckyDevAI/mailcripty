create or replace function public.validate_org_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dom text := lower(split_part(new.address, '@', 2));
  h text := lower(split_part(new.address, '@', 1));
begin
  new.address := lower(trim(new.address));
  if h !~ '^[a-z0-9][a-z0-9._-]{1,63}[a-z0-9]$' then
    raise exception 'Prefisso indirizzo non valido';
  end if;
  if not exists (
    select 1 from public.org_domains d
    where d.org_id = new.org_id and d.domain = dom and d.status <> 'suspended'
  ) then
    raise exception 'L''indirizzo deve appartenere a un dominio dell''organizzazione';
  end if;
  return new;
end;
$$;

create trigger org_members_validate
before insert or update on public.org_members
for each row execute function public.validate_org_member();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dom text := lower(split_part(coalesce(new.email, ''), '@', 2));
  v_org uuid;
begin
  insert into public.profiles (id, email, display_name, mailcripty_address)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@mailcripty.local'),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    case when lower(coalesce(new.email, '')) like '%@mailcripty.com'
      then lower(new.email) else null end
  )
  on conflict (id) do nothing;

  if lower(coalesce(new.email, '')) in ('amministra@mailcripty.com') then
    insert into public.user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;

  -- Registrazione con dominio aziendale attivo: diventa membro in attesa di approvazione.
  if dom <> '' and dom <> 'mailcripty.com' then
    select d.org_id into v_org
      from public.org_domains d
     where d.domain = dom and d.status = 'active'
     limit 1;
    if v_org is not null then
      insert into public.org_members (org_id, user_id, role, address, status)
      values (v_org, new.id, 'member', lower(new.email), 'pending')
      on conflict (org_id, user_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;