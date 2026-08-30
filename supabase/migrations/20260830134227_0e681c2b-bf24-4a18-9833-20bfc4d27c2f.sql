ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mailcripty_address text;

UPDATE public.profiles
SET mailcripty_address = lower(email)
WHERE mailcripty_address IS NULL AND lower(email) LIKE '%@mailcripty.com';

CREATE UNIQUE INDEX IF NOT EXISTS profiles_mailcripty_address_key
  ON public.profiles (lower(mailcripty_address));

CREATE TABLE IF NOT EXISTS public.reserved_handles (
  handle text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.reserved_handles TO service_role;
ALTER TABLE public.reserved_handles ENABLE ROW LEVEL SECURITY;

INSERT INTO public.reserved_handles (handle) VALUES
  ('admin'),('administrator'),('amministra'),('info'),('support'),('help'),
  ('postmaster'),('hostmaster'),('webmaster'),('abuse'),('security'),
  ('noreply'),('no-reply'),('notify'),('mail'),('mailer'),('root'),
  ('billing'),('legal'),('privacy'),('gdpr'),('sales'),('contact'),
  ('mailcripty'),('test'),('demo')
ON CONFLICT (handle) DO NOTHING;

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
  IF h !~ '^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$' THEN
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

GRANT EXECUTE ON FUNCTION public.is_handle_available(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, mailcripty_address)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, NEW.id::text || '@mailcripty.local'),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    CASE WHEN lower(COALESCE(NEW.email, '')) LIKE '%@mailcripty.com'
      THEN lower(NEW.email) ELSE NULL END
  )
  ON CONFLICT (id) DO NOTHING;

  IF lower(COALESCE(NEW.email, '')) IN ('amministra@mailcripty.com') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;