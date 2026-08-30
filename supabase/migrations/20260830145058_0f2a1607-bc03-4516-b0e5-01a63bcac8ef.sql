CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  paddle_subscription_id text NOT NULL UNIQUE,
  paddle_customer_id text NOT NULL,
  product_id text NOT NULL,
  price_id text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  environment text NOT NULL DEFAULT 'sandbox',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_paddle_id ON public.subscriptions(paddle_subscription_id);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscription"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER subscriptions_set_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.has_active_subscription(user_uuid uuid, check_env text DEFAULT 'live')
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = user_uuid
      AND environment = check_env
      AND (
        (status IN ('active','trialing','past_due') AND (current_period_end IS NULL OR current_period_end > now()))
        OR (status = 'canceled' AND current_period_end > now())
      )
  )
$$;

REVOKE EXECUTE ON FUNCTION public.has_active_subscription(uuid, text) FROM PUBLIC, anon;

-- Applica il piano acquistato all'account: accesso mantenuto fino alla scadenza pagata.
CREATE OR REPLACE FUNCTION public.sync_plan_from_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tier public.plan_tier;
  entitled boolean;
BEGIN
  tier := CASE
    WHEN NEW.product_id = 'mailcripty_top' THEN 'top'::public.plan_tier
    WHEN NEW.product_id = 'mailcripty_pro' THEN 'pro'::public.plan_tier
    ELSE NULL
  END;

  IF tier IS NULL THEN
    RETURN NEW;
  END IF;

  entitled := (NEW.status IN ('active','trialing','past_due')
                AND (NEW.current_period_end IS NULL OR NEW.current_period_end > now()))
              OR (NEW.status = 'canceled' AND NEW.current_period_end > now());

  IF entitled THEN
    INSERT INTO public.user_plans (user_id, plan, expires_at)
    VALUES (NEW.user_id, tier, NEW.current_period_end)
    ON CONFLICT (user_id) DO UPDATE
      SET plan = EXCLUDED.plan,
          expires_at = EXCLUDED.expires_at,
          updated_at = now();
  ELSE
    UPDATE public.user_plans
      SET plan = 'free'::public.plan_tier, expires_at = NULL, updated_at = now()
      WHERE user_id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_plan_from_subscription() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER subscriptions_sync_plan
  AFTER INSERT OR UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.sync_plan_from_subscription();