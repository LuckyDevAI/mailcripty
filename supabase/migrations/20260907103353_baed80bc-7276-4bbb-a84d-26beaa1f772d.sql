DROP POLICY IF EXISTS "Published releases are public" ON public.desktop_releases;
CREATE POLICY "Published releases are public" ON public.desktop_releases
  FOR SELECT TO anon, authenticated
  USING (is_published);
CREATE POLICY "Admins read unpublished releases" ON public.desktop_releases
  FOR SELECT TO authenticated
  USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Published packages are public" ON public.desktop_packages;
CREATE POLICY "Published packages are public" ON public.desktop_packages
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.desktop_releases r WHERE r.id = desktop_packages.release_id AND r.is_published));
CREATE POLICY "Admins read unpublished packages" ON public.desktop_packages
  FOR SELECT TO authenticated
  USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins manage releases" ON public.desktop_releases;
CREATE POLICY "Admins manage releases" ON public.desktop_releases FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins manage packages" ON public.desktop_packages;
CREATE POLICY "Admins manage packages" ON public.desktop_packages FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));