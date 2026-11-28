create or replace function public.claim_oauth_mail_address(_user_id uuid, _handle text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing text;
  v_address text;
begin
  if _user_id is null then
    raise exception 'Account non valido';
  end if;

  select p.mailcripty_address into v_existing
    from public.profiles p
   where p.id = _user_id
   for update;

  if not found then
    raise exception 'Profilo non trovato';
  end if;

  if v_existing is not null then
    return v_existing;
  end if;

  perform pg_advisory_xact_lock(82734114);

  if not public.check_mail_handle_available(_handle, 'mailcripty.com') then
    raise exception 'Indirizzo non disponibile';
  end if;

  v_address := lower(trim(_handle)) || '@mailcripty.com';

  update public.profiles
     set mailcripty_address = v_address
   where id = _user_id
     and mailcripty_address is null;

  if not found then
    select p.mailcripty_address into v_existing
      from public.profiles p
     where p.id = _user_id;
    return v_existing;
  end if;

  return v_address;
end;
$$;

revoke all on function public.claim_oauth_mail_address(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_oauth_mail_address(uuid, text) to service_role;