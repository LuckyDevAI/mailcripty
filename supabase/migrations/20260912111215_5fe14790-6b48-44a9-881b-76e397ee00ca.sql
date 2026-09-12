CREATE TABLE public.gmail_access (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.gmail_access TO authenticated;
GRANT ALL ON public.gmail_access TO service_role;

ALTER TABLE public.gmail_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own Gmail access"
ON public.gmail_access
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

INSERT INTO public.gmail_access (user_id)
SELECT id
FROM auth.users
WHERE deleted_at IS NULL
ON CONFLICT (user_id) DO NOTHING;