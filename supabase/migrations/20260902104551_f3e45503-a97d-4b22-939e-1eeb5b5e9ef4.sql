REVOKE ALL ON FUNCTION public.delete_expired_secure_threads() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_expired_secure_threads() TO service_role;