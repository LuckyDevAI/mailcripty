create or replace function public.resolve_login_email(_address text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  a text := public.mc_canon_address(_address);
  e text;
begin
  select p.email into e from public.profiles p
   where public.mc_canon_address(p.email) = a
      or public.mc_canon_address(coalesce(p.mailcripty_address, '')) = a
   limit 1;
  return coalesce(e, lower(trim(coalesce(_address, ''))));
end;
$$;

revoke execute on function public.resolve_login_email(text) from anon, authenticated;