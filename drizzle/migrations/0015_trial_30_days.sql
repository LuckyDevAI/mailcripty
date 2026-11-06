ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS trial_reminder_sent_at timestamptz;

-- Accesso alla posta: account esistenti prima della prova, admin, oppure abbonamento valido (prova inclusa).
CREATE OR REPLACE FUNCTION public.has_mail_access(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.has_role(_user_id, 'admin'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _user_id AND p.created_at < '2026-11-06 12:15:00+00')
    OR EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = _user_id
      AND ((s.status IN ('active','trialing','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()))
        OR (s.status = 'canceled' AND s.current_period_end > now())))
$$;
REVOKE ALL ON FUNCTION public.has_mail_access(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_mail_access(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.my_mail_access()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT public.has_mail_access(auth.uid()) $$;
REVOKE ALL ON FUNCTION public.my_mail_access() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_mail_access() TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_storage_quota()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  owner UUID := COALESCE(NEW.sender_id, NEW.recipient_id);
BEGIN
  IF owner IS NULL THEN RETURN NEW; END IF;
  IF NOT public.has_mail_access(owner) THEN
    RAISE EXCEPTION 'Prova gratuita non attiva: avvia la prova di 30 giorni o il piano Pro per continuare.';
  END IF;
  IF public.storage_used_bytes(owner) > public.plan_quota_bytes(public.current_plan(owner)) THEN
    RAISE EXCEPTION 'Spazio esaurito: aggiorna il tuo piano per continuare a inviare o ricevere messaggi.';
  END IF;
  RETURN NEW;
END;
$function$;

-- In prova: 500 MB (piano free); da attivo: spazio del piano.
CREATE OR REPLACE FUNCTION public.sync_plan_from_subscription()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  tier public.plan_tier;
  entitled boolean;
BEGIN
  tier := CASE
    WHEN NEW.product_id = 'mailcripty_top' THEN 'top'::public.plan_tier
    WHEN NEW.product_id = 'mailcripty_pro' THEN 'pro'::public.plan_tier
    ELSE NULL END;
  IF tier IS NULL THEN RETURN NEW; END IF;
  IF NEW.status = 'trialing' THEN tier := 'free'::public.plan_tier; END IF;

  entitled := (NEW.status IN ('active','trialing','past_due')
                AND (NEW.current_period_end IS NULL OR NEW.current_period_end > now()))
              OR (NEW.status = 'canceled' AND NEW.current_period_end > now());

  IF entitled THEN
    INSERT INTO public.user_plans (user_id, plan, expires_at)
    VALUES (NEW.user_id, tier, NEW.current_period_end)
    ON CONFLICT (user_id) DO UPDATE
      SET plan = EXCLUDED.plan, expires_at = EXCLUDED.expires_at, updated_at = now();
  ELSE
    UPDATE public.user_plans SET plan = 'free'::public.plan_tier, expires_at = NULL, updated_at = now()
      WHERE user_id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$function$;