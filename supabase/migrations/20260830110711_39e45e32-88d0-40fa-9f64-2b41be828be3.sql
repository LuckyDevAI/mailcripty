REVOKE ALL ON FUNCTION public.current_plan(uuid) FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.storage_used_bytes(uuid) FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.enforce_storage_quota() FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.handle_new_user_plan() FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;