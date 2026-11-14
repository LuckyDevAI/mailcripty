CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  dom text := lower(split_part(coalesce(new.email, ''), '@', 2));
  v_org uuid;
begin
  insert into public.profiles (id, email, display_name, mailcripty_address)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@mailcripty.local'),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    case when lower(coalesce(new.email, '')) like '%@mailcripty.com' then lower(new.email) else null end
  )
  on conflict (id) do nothing;

  -- I ruoli amministratore non vengono mai assegnati in base all'email di registrazione.

  if dom <> '' and dom <> 'mailcripty.com' then
    select d.org_id into v_org from public.org_domains d
     where d.domain = dom and d.status = 'active' limit 1;
    if v_org is not null then
      insert into public.org_members (org_id, user_id, role, address, status)
      values (v_org, new.id, 'member', lower(new.email), 'pending')
      on conflict (org_id, user_id) do nothing;
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.has_org_role(_user_id uuid, _org_id uuid, _role org_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog'
AS $function$
  SELECT (auth.role() = 'service_role' OR (_user_id = auth.uid() AND public.is_mfa_session_verified())) AND EXISTS (
    SELECT 1 FROM public.org_members WHERE user_id = _user_id AND org_id = _org_id AND role = _role AND status = 'active'
  );
$function$;

-- Implementazione interna, non esposta all'API.
CREATE OR REPLACE FUNCTION private.mail_access_impl(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.has_role(_user_id, 'admin'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _user_id AND p.created_at < '2026-11-06 12:15:00+00')
    OR EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = _user_id
      AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
        OR (s.status = 'canceled' AND s.current_period_end > now())))
$function$;
REVOKE EXECUTE ON FUNCTION private.mail_access_impl(uuid) FROM PUBLIC, anon, authenticated;

-- Wrapper pubblico: solo per sé stessi (o service_role).
CREATE OR REPLACE FUNCTION public.has_mail_access(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (auth.role() = 'service_role' OR _user_id = auth.uid()) AND private.mail_access_impl(_user_id)
$function$;

CREATE OR REPLACE FUNCTION public.my_mail_access()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ SELECT private.mail_access_impl(auth.uid()) $function$;

CREATE OR REPLACE FUNCTION public.enforce_storage_quota()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  owner UUID := COALESCE(NEW.sender_id, NEW.recipient_id);
BEGIN
  IF owner IS NULL THEN RETURN NEW; END IF;
  IF NOT private.mail_access_impl(owner) THEN
    RAISE EXCEPTION 'Prova gratuita non attiva: avvia la prova di 30 giorni o il piano Pro per continuare.';
  END IF;
  IF public.storage_used_bytes(owner) > public.plan_quota_bytes(public.current_plan(owner)) THEN
    RAISE EXCEPTION 'Spazio esaurito: aggiorna il tuo piano per continuare a inviare o ricevere messaggi.';
  END IF;
  RETURN NEW;
END;
$function$;