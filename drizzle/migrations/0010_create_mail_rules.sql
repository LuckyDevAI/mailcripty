CREATE TABLE public.mail_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true,
  from_contains text NOT NULL DEFAULT '',
  to_contains text NOT NULL DEFAULT '',
  subject_contains text NOT NULL DEFAULT '',
  body_contains text NOT NULL DEFAULT '',
  has_attachments boolean NOT NULL DEFAULT false,
  action text NOT NULL DEFAULT 'archive' CHECK (action IN ('archive','trash','folder','none')),
  folder_id uuid REFERENCES public.mail_folders(id) ON DELETE SET NULL,
  mark_read boolean NOT NULL DEFAULT false,
  star boolean NOT NULL DEFAULT false,
  never_spam boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mail_rules TO authenticated;
GRANT ALL ON public.mail_rules TO service_role;
ALTER TABLE public.mail_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own rules" ON public.mail_rules FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX mail_rules_user_idx ON public.mail_rules(user_id);
CREATE TRIGGER mail_rules_updated_at BEFORE UPDATE ON public.mail_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();