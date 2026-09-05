CREATE OR REPLACE FUNCTION public.admin_platform_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Accesso riservato agli amministratori';
  END IF;

  SELECT jsonb_build_object(
    'messages', (
      SELECT jsonb_build_object(
        'total', count(*),
        'inbound', count(*) FILTER (WHERE direction = 'inbound'),
        'outbound', count(*) FILTER (WHERE direction = 'outbound'),
        'encrypted', count(*) FILTER (WHERE is_encrypted),
        'plain', count(*) FILTER (WHERE NOT is_encrypted),
        'spam', count(*) FILTER (WHERE is_spam),
        'unread', count(*) FILTER (WHERE read_at IS NULL),
        'deleted', count(*) FILTER (WHERE deleted_at IS NOT NULL),
        'last30d', count(*) FILTER (WHERE created_at > now() - interval '30 days'),
        'last7d', count(*) FILTER (WHERE created_at > now() - interval '7 days'),
        'bytes', COALESCE(sum(
          COALESCE(octet_length(ciphertext),0) + COALESCE(octet_length(encrypted_aes_key),0) +
          COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0) +
          COALESCE(octet_length(plain_subject),0) + COALESCE(octet_length(plain_body),0)
        ),0)
      ) FROM public.messages
    ),
    'attachments', (
      SELECT jsonb_build_object(
        'count', count(*),
        'bytes', COALESCE(sum(size_bytes),0)
      ) FROM public.attachments
    ),
    'users', (
      SELECT jsonb_build_object(
        'total', count(*),
        'new30d', count(*) FILTER (WHERE created_at > now() - interval '30 days')
      ) FROM public.profiles
    ),
    'plans', (
      SELECT COALESCE(jsonb_object_agg(plan, n), '{}'::jsonb) FROM (
        SELECT plan::text AS plan, count(*) AS n FROM public.user_plans
        WHERE expires_at IS NULL OR expires_at > now()
        GROUP BY plan
      ) p
    ),
    'quotaBytes', (
      SELECT COALESCE(sum(public.plan_quota_bytes(
        CASE WHEN up.expires_at IS NULL OR up.expires_at > now()
          THEN up.plan ELSE 'free'::public.plan_tier END)),0)
      FROM public.user_plans up
    ),
    'topSenders', (
      SELECT COALESCE(jsonb_agg(x), '[]'::jsonb) FROM (
        SELECT sender_email AS email, count(*) AS n
        FROM public.messages
        GROUP BY sender_email ORDER BY count(*) DESC LIMIT 5
      ) x
    ),
    'generatedAt', now()
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_platform_stats() FROM public;
GRANT EXECUTE ON FUNCTION public.admin_platform_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_platform_stats() TO service_role;