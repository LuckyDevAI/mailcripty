CREATE OR REPLACE FUNCTION public.is_mfa_session_verified()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT auth.uid() IS NOT NULL AND (
    COALESCE(auth.jwt()->>'aal', '') = 'aal2'
    OR NOT EXISTS (
      SELECT 1 FROM auth.mfa_factors
      WHERE user_id = auth.uid() AND status = 'verified'
    )
  );
$function$;
REVOKE ALL ON FUNCTION public.is_mfa_session_verified() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_mfa_session_verified() TO authenticated, service_role;
COMMENT ON FUNCTION public.is_mfa_session_verified() IS 'Caller-only MFA authorization: verified factors require AAL2; accounts without verified factors retain password access. No factor secrets or arbitrary user IDs are exposed.';

DO $block$
DECLARE t record;
BEGIN
  FOR t IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND c.relrowsecurity
  LOOP
    EXECUTE format('CREATE POLICY require_completed_mfa ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.is_mfa_session_verified())) WITH CHECK ((SELECT public.is_mfa_session_verified()))', t.relname);
  END LOOP;
END;
$block$;

CREATE POLICY require_completed_mfa ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated
USING ((SELECT public.is_mfa_session_verified()))
WITH CHECK ((SELECT public.is_mfa_session_verified()));

CREATE OR REPLACE FUNCTION public.has_org_role(_user_id uuid, _org_id uuid, _role public.org_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $function$
  SELECT (auth.role() = 'service_role' OR public.is_mfa_session_verified()) AND EXISTS (
    SELECT 1 FROM public.org_members WHERE user_id = _user_id AND org_id = _org_id AND role = _role AND status = 'active'
  );
$function$;
REVOKE EXECUTE ON FUNCTION public.has_org_role(uuid, uuid, public.org_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, uuid, public.org_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_org_member(_user_id uuid, _org_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $function$
  SELECT (auth.role() = 'service_role' OR public.is_mfa_session_verified()) AND EXISTS (
    SELECT 1 FROM public.org_members WHERE user_id = _user_id AND org_id = _org_id AND status = 'active'
  );
$function$;
REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_vault_secret(p_name text, p_secret text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $function$
DECLARE v_id uuid;
BEGIN
  IF NOT public.is_mfa_session_verified() OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Secondo fattore o autorizzazione amministratore mancanti' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_id FROM vault.secrets WHERE name = p_name LIMIT 1;
  IF v_id IS NULL THEN
    PERFORM vault.create_secret(p_secret, p_name);
  ELSE
    PERFORM vault.update_secret(v_id, p_secret, p_name);
  END IF;
END;
$function$;

-- These directory RPCs are pre-login/internal helpers already called via server handlers;
-- implicit PUBLIC execution would bypass their maintained authorization boundary.
REVOKE EXECUTE ON FUNCTION public.resolve_login_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(text) TO service_role;
REVOKE EXECUTE ON FUNCTION public.resolve_inbound_recipient(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_inbound_recipient(text) TO service_role;
NOTIFY pgrst, 'reload schema';