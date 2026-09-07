-- 1) has_role privato (definer) per le policy su user_roles, evita ricorsione
CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;

DROP POLICY IF EXISTS "Admins manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins read all roles" ON public.user_roles;
CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins read all roles" ON public.user_roles FOR SELECT TO authenticated
  USING (private.has_role(auth.uid(), 'admin'));

-- 2) public.has_role diventa SECURITY INVOKER (usa le policy di user_roles)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- 3) admin_platform_stats: solo service_role, con verifica esplicita del richiedente
DROP FUNCTION IF EXISTS public.admin_platform_stats();
CREATE OR REPLACE FUNCTION public.admin_platform_stats(_requester uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  result jsonb;
BEGIN
  IF NOT private.has_role(_requester, 'admin') THEN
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
      SELECT jsonb_build_object('count', count(*), 'bytes', COALESCE(sum(size_bytes),0))
      FROM public.attachments
    ),
    'users', (
      SELECT jsonb_build_object('total', count(*), 'new30d', count(*) FILTER (WHERE created_at > now() - interval '30 days'))
      FROM public.profiles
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
        FROM public.messages GROUP BY sender_email ORDER BY count(*) DESC LIMIT 5
      ) x
    ),
    'generatedAt', now()
  ) INTO result;

  RETURN result;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_platform_stats(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_platform_stats(uuid) TO service_role;

-- 4) lookup_recipient: solo service_role (chiamata dal server dopo verifica sessione)
CREATE OR REPLACE FUNCTION public.lookup_recipient(_address text)
RETURNS TABLE(id uuid, email text, public_key_jwk text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  RETURN QUERY
  SELECT p.id, p.email, p.public_key_jwk
  FROM public.profiles p
  WHERE p.public_key_jwk IS NOT NULL
    AND (lower(p.email) = lower(trim(_address))
      OR lower(coalesce(p.mailcripty_address, '')) = lower(trim(_address)))
  UNION ALL
  SELECT p.id, a.address AS email, p.public_key_jwk
  FROM public.user_aliases a
  JOIN public.profiles p ON p.id = a.user_id
  WHERE p.public_key_jwk IS NOT NULL
    AND lower(a.address) = lower(trim(_address))
  LIMIT 1;
END;
$function$;
REVOKE ALL ON FUNCTION public.lookup_recipient(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_recipient(text) TO service_role;

-- 5) is_handle_available: solo service_role
REVOKE ALL ON FUNCTION public.is_handle_available(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_handle_available(text) TO service_role;

-- 6) Contenuto dei messaggi immodificabile dagli utenti finali
CREATE OR REPLACE FUNCTION private.messages_protect_content()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR current_user = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.recipient_id IS DISTINCT FROM OLD.recipient_id
     OR NEW.sender_email IS DISTINCT FROM OLD.sender_email
     OR NEW.recipient_email IS DISTINCT FROM OLD.recipient_email
     OR NEW.external_address IS DISTINCT FROM OLD.external_address
     OR NEW.direction IS DISTINCT FROM OLD.direction
     OR NEW.is_encrypted IS DISTINCT FROM OLD.is_encrypted
     OR NEW.iv IS DISTINCT FROM OLD.iv
     OR NEW.ciphertext IS DISTINCT FROM OLD.ciphertext
     OR NEW.encrypted_aes_key IS DISTINCT FROM OLD.encrypted_aes_key
     OR NEW.sender_iv IS DISTINCT FROM OLD.sender_iv
     OR NEW.sender_ciphertext IS DISTINCT FROM OLD.sender_ciphertext
     OR NEW.sender_encrypted_aes_key IS DISTINCT FROM OLD.sender_encrypted_aes_key
     OR NEW.plain_subject IS DISTINCT FROM OLD.plain_subject
     OR NEW.plain_body IS DISTINCT FROM OLD.plain_body
     OR NEW.has_attachments IS DISTINCT FROM OLD.has_attachments
     OR NEW.in_reply_to IS DISTINCT FROM OLD.in_reply_to
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at
     OR NEW.status IS DISTINCT FROM OLD.status
  THEN
    RAISE EXCEPTION 'Il contenuto di un messaggio inviato non puo essere modificato';
  END IF;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.messages_protect_content() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS messages_protect_content ON public.messages;
CREATE TRIGGER messages_protect_content
BEFORE UPDATE ON public.messages
FOR EACH ROW EXECUTE FUNCTION private.messages_protect_content();

-- 7) Cassette protette: nessun accesso diretto per visitatori non autenticati
REVOKE ALL ON TABLE public.secure_threads FROM anon;
REVOKE ALL ON TABLE public.secure_messages FROM anon;
GRANT SELECT, DELETE ON public.secure_threads TO authenticated;
GRANT SELECT ON public.secure_messages TO authenticated;
GRANT ALL ON public.secure_threads TO service_role;
GRANT ALL ON public.secure_messages TO service_role;