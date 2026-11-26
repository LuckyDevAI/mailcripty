DROP POLICY IF EXISTS "Ognuno crea le proprie segnalazioni" ON public.spam_feedback;
REVOKE INSERT ON public.spam_feedback FROM authenticated;

CREATE OR REPLACE FUNCTION public.guard_org_domain_activation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' OR current_user IN ('postgres','supabase_admin') THEN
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
END $$;

DROP TRIGGER IF EXISTS org_domains_guard_activation ON public.org_domains;
CREATE TRIGGER org_domains_guard_activation BEFORE INSERT OR UPDATE ON public.org_domains
FOR EACH ROW EXECUTE FUNCTION public.guard_org_domain_activation();