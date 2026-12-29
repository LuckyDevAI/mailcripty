-- Una chiave pubblica per alias condiviso: chi scrive non vede i partecipanti.
-- Nessuna cancellazione a cascata dall'alias: le chiavi servono a leggere la posta già ricevuta.
CREATE TABLE public.shared_alias_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alias_id uuid REFERENCES public.user_aliases(id) ON DELETE SET NULL,
  key_id text NOT NULL,
  public_key_jwk text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shared_alias_keys_alias_idx ON public.shared_alias_keys (alias_id, created_at DESC);
REVOKE ALL ON public.shared_alias_keys FROM anon, authenticated;
GRANT ALL ON public.shared_alias_keys TO service_role;
ALTER TABLE public.shared_alias_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages shared alias keys" ON public.shared_alias_keys FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE public.shared_alias_key_wraps (
  alias_key_id uuid NOT NULL REFERENCES public.shared_alias_keys(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_key_id text NOT NULL,
  iv text NOT NULL,
  ciphertext text NOT NULL,
  encrypted_aes_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (alias_key_id, user_id)
);
CREATE INDEX shared_alias_key_wraps_user_idx ON public.shared_alias_key_wraps (user_id);
REVOKE ALL ON public.shared_alias_key_wraps FROM anon, authenticated;
GRANT SELECT ON public.shared_alias_key_wraps TO authenticated;
GRANT ALL ON public.shared_alias_key_wraps TO service_role;
ALTER TABLE public.shared_alias_key_wraps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own wrapped alias keys" ON public.shared_alias_key_wraps FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY require_completed_mfa ON public.shared_alias_key_wraps AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.is_mfa_session_verified())) WITH CHECK ((SELECT public.is_mfa_session_verified()));
CREATE POLICY require_active_account ON public.shared_alias_key_wraps AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT NOT private.is_account_suspended((SELECT auth.uid()))))
  WITH CHECK ((SELECT NOT private.is_account_suspended((SELECT auth.uid()))));