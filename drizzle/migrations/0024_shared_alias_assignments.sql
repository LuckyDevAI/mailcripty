CREATE TABLE public.shared_alias_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alias_id uuid NOT NULL REFERENCES public.user_aliases(id) ON DELETE CASCADE,
  manager_id uuid NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (alias_id, manager_id)
);
CREATE INDEX shared_alias_assignments_manager_idx ON public.shared_alias_assignments(manager_id);

GRANT SELECT ON public.shared_alias_assignments TO authenticated;
GRANT ALL ON public.shared_alias_assignments TO service_role;

ALTER TABLE public.shared_alias_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read shared aliases" ON public.shared_alias_assignments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Managers read own shared aliases" ON public.shared_alias_assignments
  FOR SELECT TO authenticated USING (manager_id = auth.uid());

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
  v_plan public.plan_tier;
  -- Limite alias per piano: FREE 0, PRO 4, TOP 10; 100 per amministratore e manager approvati.
  v_max_aliases int;
begin
  if new.user_id = '083da989-e27f-482d-872e-41ef85e0fdf3'
     or exists (select 1 from public.user_roles r where r.user_id = new.user_id and r.role::text in ('admin','manager')) then
    v_max_aliases := 100;
  else
    select p.plan into v_plan
      from public.user_plans p
     where p.user_id = new.user_id
       and (p.expires_at is null or p.expires_at > now());
    v_max_aliases := case coalesce(v_plan, 'free'::public.plan_tier)
                       when 'top' then 10
                       when 'pro' then 4
                       else 0 end;
  end if;

  if dom in ('mailcripty.com', 'mailcripty.eu') then
    new.org_domain_id := null;
  else
    select d.id into v_domain_id
      from public.org_domains d
      join public.org_members m on m.org_id = d.org_id
     where d.domain = dom and d.status = 'active'
       and m.user_id = new.user_id and m.status = 'active';
    if v_domain_id is null then
      raise exception 'Gli alias devono terminare con @mailcripty.com, @mailcripty.eu o con un dominio aziendale attivo del tuo account';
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
    if v_max_aliases = 0 then
      raise exception 'Gli alias sono disponibili dal piano PRO (4 alias) e TOP (10 alias)';
    else
      raise exception 'Hai gia raggiunto il massimo di % alias del tuo piano', v_max_aliases;
    end if;
  end if;
  new.address := addr;
  return new;
end;
$function$;