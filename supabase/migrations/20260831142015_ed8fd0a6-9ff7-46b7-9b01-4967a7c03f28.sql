CREATE TABLE public.mail_signatures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  content text NOT NULL DEFAULT '',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mail_signatures TO authenticated;
GRANT ALL ON public.mail_signatures TO service_role;

ALTER TABLE public.mail_signatures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own signatures" ON public.mail_signatures
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX mail_signatures_user_idx ON public.mail_signatures (user_id, created_at);

CREATE TRIGGER mail_signatures_updated_at
  BEFORE UPDATE ON public.mail_signatures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();