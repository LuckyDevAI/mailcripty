CREATE TYPE public.plan_tier AS ENUM ('free','pro','top');

CREATE TABLE public.user_plans (
  user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan public.plan_tier NOT NULL DEFAULT 'free',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.user_plans TO authenticated;
GRANT ALL ON public.user_plans TO service_role;
ALTER TABLE public.user_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own plan" ON public.user_plans
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.plan_quota_bytes(_plan public.plan_tier)
RETURNS BIGINT LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _plan
    WHEN 'free' THEN 1073741824::bigint
    WHEN 'pro' THEN 10737418240::bigint
    WHEN 'top' THEN 53687091200::bigint
  END
$$;

CREATE OR REPLACE FUNCTION public.current_plan(_user_id UUID)
RETURNS public.plan_tier LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(
    (SELECT plan FROM public.user_plans
      WHERE user_id = _user_id AND (expires_at IS NULL OR expires_at > now())),
    'free'::public.plan_tier)
$$;

CREATE OR REPLACE FUNCTION public.storage_used_bytes(_user_id UUID)
RETURNS BIGINT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(
    octet_length(ciphertext) + octet_length(encrypted_aes_key) +
    COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0)
  ),0)::bigint
  FROM public.messages
  WHERE sender_id = _user_id OR recipient_id = _user_id
$$;

CREATE OR REPLACE FUNCTION public.enforce_storage_quota()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.storage_used_bytes(NEW.sender_id) > public.plan_quota_bytes(public.current_plan(NEW.sender_id)) THEN
    RAISE EXCEPTION 'Spazio esaurito: aggiorna il tuo piano per continuare a inviare messaggi.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER messages_quota_check
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.enforce_storage_quota();

CREATE OR REPLACE FUNCTION public.handle_new_user_plan()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_plans (user_id, plan) VALUES (NEW.id, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_plan
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_plan();

INSERT INTO public.user_plans (user_id, plan)
SELECT id, 'free' FROM auth.users ON CONFLICT (user_id) DO NOTHING;