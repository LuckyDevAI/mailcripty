ALTER TABLE public.user_aliases ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.resolve_inbound_recipient(_address text)
 RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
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
   where al.is_active and public.mc_canon_address(al.address) = a limit 1;
  if uid is not null then return uid; end if;

  select m.user_id into uid
    from public.org_members m
    join public.org_domains d on d.org_id = m.org_id and d.status = 'active'
   where m.status = 'active' and public.mc_canon_address(m.address) = a
   limit 1;
  return uid;
end;
$function$;

CREATE OR REPLACE FUNCTION public.lookup_recipient(_address text)
 RETURNS TABLE(id uuid, email text, public_key_jwk text)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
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
  where p.public_key_jwk is not null and al.is_active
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
$function$;