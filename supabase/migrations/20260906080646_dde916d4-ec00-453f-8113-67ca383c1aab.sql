CREATE TABLE public.account_moderation (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  suspended BOOLEAN NOT NULL DEFAULT false,
  mail_frozen BOOLEAN NOT NULL DEFAULT false,
  metadata_delivery BOOLEAN NOT NULL DEFAULT false,
  note TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT ON public.account_moderation TO authenticated;
GRANT ALL ON public.account_moderation TO service_role;

ALTER TABLE public.account_moderation ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own moderation state readable"
ON public.account_moderation FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER account_moderation_updated_at
BEFORE UPDATE ON public.account_moderation
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();