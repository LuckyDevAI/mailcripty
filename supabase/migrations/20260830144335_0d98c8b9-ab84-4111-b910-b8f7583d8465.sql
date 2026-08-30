CREATE TABLE public.user_aliases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  address text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX user_aliases_address_key ON public.user_aliases (lower(address));
CREATE INDEX user_aliases_user_id_idx ON public.user_aliases (user_id);

GRANT SELECT, INSERT, DELETE ON public.user_aliases TO authenticated;
GRANT ALL ON public.user_aliases TO service_role;

ALTER TABLE public.user_aliases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own aliases" ON public.user_aliases
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins read all aliases" ON public.user_aliases
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own aliases" ON public.user_aliases
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own aliases" ON public.user_aliases
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.validate_user_alias()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  h text;
  addr text := lower(trim(NEW.address));
BEGIN
  IF addr NOT LIKE '%@mailcripty.com' THEN
    RAISE EXCEPTION 'Gli alias devono terminare con @mailcripty.com';
  END IF;
  h := split_part(addr, '@', 1);
  IF h !~ '^[a-z0-9][a-z0-9._-]{2,18}[a-z0-9]$' THEN
    RAISE EXCEPTION 'Prefisso alias non valido';
  END IF;
  IF EXISTS (SELECT 1 FROM public.reserved_handles WHERE handle = h) THEN
    RAISE EXCEPTION 'Alias riservato';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE lower(mailcripty_address) = addr OR lower(email) = addr
  ) THEN
    RAISE EXCEPTION 'Indirizzo gia in uso';
  END IF;
  IF (SELECT count(*) FROM public.user_aliases WHERE user_id = NEW.user_id) >= 4 THEN
    RAISE EXCEPTION 'Hai gia raggiunto il massimo di 4 alias';
  END IF;
  NEW.address := addr;
  RETURN NEW;
END;
$$;

CREATE TRIGGER user_aliases_validate
BEFORE INSERT ON public.user_aliases
FOR EACH ROW EXECUTE FUNCTION public.validate_user_alias();

CREATE OR REPLACE FUNCTION public.is_handle_available(_handle text)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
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
  IF EXISTS (
    SELECT 1 FROM public.user_aliases WHERE lower(address) = h || '@mailcripty.com'
  ) THEN
    RETURN false;
  END IF;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.lookup_recipient(_address text)
RETURNS TABLE(id uuid, email text, public_key_jwk text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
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
  LIMIT 1
$$;