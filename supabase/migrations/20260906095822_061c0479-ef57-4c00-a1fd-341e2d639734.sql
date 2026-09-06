GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_account_suspended(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_mail_blocked(uuid) TO authenticated;