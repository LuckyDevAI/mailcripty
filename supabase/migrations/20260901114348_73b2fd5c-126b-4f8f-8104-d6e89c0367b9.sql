CREATE TABLE public.desktop_releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL UNIQUE,
  notes text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.desktop_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  release_id uuid NOT NULL REFERENCES public.desktop_releases(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('win32','darwin','linux')),
  object_path text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  sha256 text NOT NULL,
  signature text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (release_id, platform)
);

GRANT SELECT ON public.desktop_releases TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.desktop_releases TO authenticated;
GRANT ALL ON public.desktop_releases TO service_role;

GRANT SELECT ON public.desktop_packages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.desktop_packages TO authenticated;
GRANT ALL ON public.desktop_packages TO service_role;

ALTER TABLE public.desktop_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.desktop_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published releases are public" ON public.desktop_releases
  FOR SELECT TO anon, authenticated USING (is_published OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage releases" ON public.desktop_releases
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Published packages are public" ON public.desktop_packages
  FOR SELECT TO anon, authenticated USING (
    EXISTS (SELECT 1 FROM public.desktop_releases r
      WHERE r.id = release_id AND (r.is_published OR public.has_role(auth.uid(), 'admin')))
  );
CREATE POLICY "Admins manage packages" ON public.desktop_packages
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER desktop_releases_updated_at BEFORE UPDATE ON public.desktop_releases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Admins read desktop packages" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'desktop-releases' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins upload desktop packages" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'desktop-releases' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update desktop packages" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'desktop-releases' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete desktop packages" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'desktop-releases' AND public.has_role(auth.uid(),'admin'));