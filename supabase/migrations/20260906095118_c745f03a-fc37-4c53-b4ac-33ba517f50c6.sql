-- Lock down SECURITY DEFINER functions
REVOKE ALL ON FUNCTION public.admin_platform_stats() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_handle_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_handle_available(text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
REVOKE ALL ON FUNCTION public.lookup_recipient(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_recipient(text) TO authenticated;

-- Require an authenticated caller inside the recipient lookup
CREATE OR REPLACE FUNCTION public.lookup_recipient(_address text)
RETURNS TABLE(id uuid, email text, public_key_jwk text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Accesso non consentito';
  END IF;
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
REVOKE ALL ON FUNCTION public.lookup_recipient(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_recipient(text) TO authenticated;