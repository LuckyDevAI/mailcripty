CREATE TABLE public.storage_alert_log (
  user_id uuid PRIMARY KEY,
  last_sent_at timestamptz NOT NULL DEFAULT now(),
  last_percent numeric
);
GRANT ALL ON public.storage_alert_log TO service_role;
ALTER TABLE public.storage_alert_log ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.users_over_storage_threshold(_threshold numeric DEFAULT 0.8)
RETURNS TABLE(user_id uuid, email text, plan text, used_bytes bigint, quota_bytes bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH usage AS (
    SELECT uid, sum(b)::bigint AS used FROM (
      SELECT recipient_id AS uid, coalesce(length(ciphertext),0)+coalesce(length(encrypted_aes_key),0) AS b FROM messages WHERE recipient_id IS NOT NULL
      UNION ALL
      SELECT sender_id, coalesce(length(sender_ciphertext),0)+coalesce(length(sender_encrypted_aes_key),0) FROM messages WHERE sender_id IS NOT NULL
    ) x GROUP BY uid
  ), plans AS (
    SELECT p.id AS uid, p.email,
      CASE WHEN up.plan IS NOT NULL AND (up.expires_at IS NULL OR up.expires_at > now()) THEN up.plan::text ELSE 'free' END AS plan
    FROM profiles p LEFT JOIN user_plans up ON up.user_id = p.id
  )
  SELECT pl.uid, pl.email, pl.plan, u.used,
    (CASE pl.plan WHEN 'top' THEN 50::bigint*1073741824 WHEN 'pro' THEN 10::bigint*1073741824 ELSE 512::bigint*1048576 END)
  FROM plans pl JOIN usage u ON u.uid = pl.uid
  WHERE u.used >= _threshold * (CASE pl.plan WHEN 'top' THEN 50::bigint*1073741824 WHEN 'pro' THEN 10::bigint*1073741824 ELSE 512::bigint*1048576 END);
$$;
REVOKE ALL ON FUNCTION public.users_over_storage_threshold(numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.users_over_storage_threshold(numeric) TO service_role;