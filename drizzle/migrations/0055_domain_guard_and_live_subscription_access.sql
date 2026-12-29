-- As SECURITY DEFINER, current_user was always the owner (postgres), so the guard never fired.
CREATE OR REPLACE FUNCTION public.guard_org_domain_activation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('service_role', 'postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'active' OR NEW.verified_at IS NOT NULL THEN
      RAISE EXCEPTION 'Domain activation requires server-side DNS verification';
    END IF;
  ELSE
    IF (NEW.status = 'active' AND OLD.status IS DISTINCT FROM 'active')
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
       OR NEW.domain IS DISTINCT FROM OLD.domain THEN
      RAISE EXCEPTION 'Domain activation requires server-side DNS verification';
    END IF;
  END IF;
  RETURN NEW;
END $function$;

REVOKE EXECUTE ON FUNCTION public.guard_org_domain_activation() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.validate_org_member() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.mail_access_impl(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT public.has_role(_user_id, 'admin'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _user_id AND p.created_at < '2026-11-06 12:15:00+00')
    OR EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = _user_id
      AND s.environment = 'live'
      AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
        OR (s.status = 'canceled' AND s.current_period_end > now())))
$function$;