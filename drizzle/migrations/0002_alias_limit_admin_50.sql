CREATE OR REPLACE FUNCTION public.validate_user_alias()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  h text;
  addr text := lower(trim(new.address));
  dom text := lower(split_part(addr, '@', 2));
  canon text;
  v_domain_id uuid;
  -- Limite alias: 50 per l'account amministratore, 4 per tutti gli altri.
  v_max_aliases int := case when new.user_id = '083da989-e27f-482d-872e-41ef85e0fdf3'
                            then 50 else 4 end;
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
  if (select count(*) from public.user_aliases where user_id = new.user_id) >= v_max_aliases
     and tg_op = 'INSERT' then
    raise exception 'Hai gia raggiunto il massimo di % alias', v_max_aliases;
  end if;
  new.address := addr;
  return new;
end;
$function$;