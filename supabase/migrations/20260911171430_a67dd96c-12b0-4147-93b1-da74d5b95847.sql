GRANT SELECT ON public.desktop_releases TO anon, authenticated;
GRANT SELECT ON public.desktop_packages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.desktop_releases TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.desktop_packages TO authenticated;
GRANT ALL ON public.desktop_releases TO service_role;
GRANT ALL ON public.desktop_packages TO service_role;