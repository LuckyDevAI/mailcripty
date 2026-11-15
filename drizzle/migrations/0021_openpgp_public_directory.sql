CREATE TABLE public.mail_openpgp_keys (
  address text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  domain text NOT NULL CHECK (domain IN ('mailcripty.com', 'mailcripty.eu')),
  local_part text NOT NULL CHECK (length(local_part) BETWEEN 1 AND 64),
  wkd_hash text NOT NULL CHECK (wkd_hash ~ '^[ybndrfg8ejkmcpqxot1uwisza345h769]{32}$'),
  public_key_base64 text NOT NULL CHECK (length(public_key_base64) BETWEEN 80 AND 349528 AND public_key_base64 ~ '^[A-Za-z0-9+/]+={0,2}$'),
  fingerprint text NOT NULL CHECK (fingerprint ~ '^([A-F0-9]{40}|[A-F0-9]{64})$'),
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (address = local_part || '@' || domain),
  UNIQUE (domain, wkd_hash)
);
GRANT SELECT ON public.mail_openpgp_keys TO authenticated;
GRANT ALL ON public.mail_openpgp_keys TO service_role;
ALTER TABLE public.mail_openpgp_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read OpenPGP records after MFA" ON public.mail_openpgp_keys FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) AND public.is_mfa_session_verified());
CREATE POLICY "Service manages verified OpenPGP records" ON public.mail_openpgp_keys FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE OR REPLACE FUNCTION public.guard_openpgp_identity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF public.resolve_inbound_recipient(NEW.address) IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'OpenPGP address is not owned by this account';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_openpgp_identity() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_openpgp_identity BEFORE INSERT OR UPDATE ON public.mail_openpgp_keys FOR EACH ROW EXECUTE FUNCTION public.guard_openpgp_identity();
CREATE OR REPLACE FUNCTION public.lookup_wkd_key(_domain text, _hash text, _local text DEFAULT NULL)
RETURNS TABLE(address text, public_key_base64 text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT k.address, k.public_key_base64 FROM public.mail_openpgp_keys k
  WHERE _domain IN ('mailcripty.com', 'mailcripty.eu')
    AND length(_hash) = 32 AND _hash ~ '^[ybndrfg8ejkmcpqxot1uwisza345h769]{32}$'
    AND (_local IS NULL OR (length(_local) BETWEEN 1 AND 64 AND _local !~ '[[:space:]@/\\]'))
    AND k.domain = _domain AND k.wkd_hash = _hash AND k.published
    AND (_local IS NULL OR k.local_part = translate(_local, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'))
    AND public.resolve_inbound_recipient(k.address) = k.user_id
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.lookup_wkd_key(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_wkd_key(text, text, text) TO anon, authenticated, service_role;
COMMENT ON TABLE public.mail_openpgp_keys IS 'WKD preparation only: WebCrypto JWKs are not OpenPGP keys. Publish valid address-bound OpenPGP certificates only after the client supports PGP/MIME reception. No private key material.';
COMMENT ON FUNCTION public.lookup_wkd_key(text, text, text) IS 'Public exact-hash lookup only; no account identifiers, private keys or list access.';