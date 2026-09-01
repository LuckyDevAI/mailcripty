CREATE TABLE public.translation_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lang text NOT NULL,
  key text NOT NULL,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE (lang, key)
);

GRANT SELECT ON public.translation_overrides TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.translation_overrides TO authenticated;
GRANT ALL ON public.translation_overrides TO service_role;

ALTER TABLE public.translation_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read translations"
ON public.translation_overrides FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Admins can insert translations"
ON public.translation_overrides FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update translations"
ON public.translation_overrides FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete translations"
ON public.translation_overrides FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));