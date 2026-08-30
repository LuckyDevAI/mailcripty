DROP POLICY IF EXISTS "Authenticated users can read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins read all profiles" ON public.profiles;

CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins read all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.lookup_recipient(_address text)
RETURNS TABLE (id uuid, email text, public_key_jwk text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.email, p.public_key_jwk
  FROM public.profiles p
  WHERE p.public_key_jwk IS NOT NULL
    AND (lower(p.email) = lower(trim(_address))
      OR lower(coalesce(p.mailcripty_address, '')) = lower(trim(_address)))
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.lookup_recipient(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.lookup_recipient(text) TO authenticated;