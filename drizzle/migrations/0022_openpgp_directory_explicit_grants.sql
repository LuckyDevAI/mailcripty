REVOKE ALL ON TABLE public.mail_openpgp_keys FROM anon, authenticated;
GRANT SELECT ON TABLE public.mail_openpgp_keys TO authenticated;
GRANT ALL ON TABLE public.mail_openpgp_keys TO service_role;