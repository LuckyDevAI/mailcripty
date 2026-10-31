CREATE OR REPLACE FUNCTION public.resolve_inbound_recipient(_address text)
 RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  a text := public.mc_canon_address(_address);
  uid uuid;
begin
  -- Un alias attivo esplicito prevale sul profilo con lo stesso indirizzo (unificazione caselle).
  select al.user_id into uid from public.user_aliases al
   where al.is_active and public.mc_canon_address(al.address) = a limit 1;
  if uid is not null then return uid; end if;

  select p.id into uid from public.profiles p
   where public.mc_canon_address(p.email) = a
      or public.mc_canon_address(coalesce(p.mailcripty_address, '')) = a
   limit 1;
  if uid is not null then return uid; end if;

  select m.user_id into uid
    from public.org_members m
    join public.org_domains d on d.org_id = m.org_id and d.status = 'active'
   where m.status = 'active' and public.mc_canon_address(m.address) = a
   limit 1;
  return uid;
end;
$function$;