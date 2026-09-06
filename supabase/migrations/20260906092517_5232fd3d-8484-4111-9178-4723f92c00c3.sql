REVOKE ALL ON FUNCTION public.is_account_blocked(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_account_moderation_messages() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_account_moderation_secure_threads() FROM PUBLIC, anon, authenticated;