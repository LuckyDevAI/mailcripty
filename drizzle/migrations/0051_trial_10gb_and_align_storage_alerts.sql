CREATE OR REPLACE FUNCTION public.plan_quota_bytes(_plan public.plan_tier)
RETURNS bigint
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  SELECT CASE _plan
    WHEN 'free' THEN 10737418240::bigint
    WHEN 'pro' THEN 16106127360::bigint
    WHEN 'top' THEN 42949672960::bigint
  END
$function$;

CREATE OR REPLACE FUNCTION public.mailbox_storage_bytes()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT (
    COALESCE((SELECT SUM(
      COALESCE(octet_length(ciphertext), 0) + COALESCE(octet_length(encrypted_aes_key), 0) +
      COALESCE(octet_length(sender_ciphertext), 0) + COALESCE(octet_length(sender_encrypted_aes_key), 0) +
      COALESCE(octet_length(plain_subject), 0) + COALESCE(octet_length(plain_body), 0) +
      COALESCE(octet_length(html_envelope::text), 0)
    ) FROM public.messages), 0)
    + COALESCE((SELECT SUM(size_bytes) FROM public.attachments), 0)
  )::bigint
$function$;

CREATE OR REPLACE FUNCTION public.users_over_storage_threshold(_threshold numeric DEFAULT 0.8)
RETURNS TABLE(user_id uuid, email text, plan text, used_bytes bigint, quota_bytes bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH evaluated AS (
    SELECT
      p.id AS user_id,
      p.email,
      public.current_plan(p.id) AS plan_tier,
      public.storage_used_bytes(p.id) AS used_bytes
    FROM public.profiles p
  )
  SELECT
    e.user_id,
    e.email,
    e.plan_tier::text AS plan,
    e.used_bytes,
    public.plan_quota_bytes(e.plan_tier) AS quota_bytes
  FROM evaluated e
  WHERE e.used_bytes >= _threshold * public.plan_quota_bytes(e.plan_tier);
$function$;

REVOKE ALL ON FUNCTION public.users_over_storage_threshold(numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.users_over_storage_threshold(numeric) TO service_role;