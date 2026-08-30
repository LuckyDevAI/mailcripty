CREATE OR REPLACE FUNCTION public.is_handle_available(_handle text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  h text := lower(trim(coalesce(_handle, '')));
BEGIN
  IF h !~ '^[a-z0-9][a-z0-9._-]{2,18}[a-z0-9]$' THEN
    RETURN false;
  END IF;
  IF EXISTS (SELECT 1 FROM public.reserved_handles WHERE handle = h) THEN
    RETURN false;
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE lower(mailcripty_address) = h || '@mailcripty.com'
       OR lower(email) = h || '@mailcripty.com'
  ) THEN
    RETURN false;
  END IF;
  RETURN true;
END;
$$;