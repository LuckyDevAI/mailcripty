CREATE OR REPLACE FUNCTION private.owns_sender_address(_user uuid, _addr text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT coalesce(trim(_addr), '') <> '' AND (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = _user
        AND public.mc_canon_address(_addr) IN (
          public.mc_canon_address(coalesce(p.mailcripty_address, p.email)),
          public.mc_canon_address(p.email)
        )
    )
    OR EXISTS (
      SELECT 1 FROM public.user_aliases a
      WHERE a.user_id = _user AND a.is_active
        AND public.mc_canon_address(a.address) = public.mc_canon_address(_addr)
    )
    OR EXISTS (
      SELECT 1 FROM public.shared_alias_assignments s
      JOIN public.user_aliases a ON a.id = s.alias_id
      WHERE s.manager_id = _user AND a.is_active
        AND public.mc_canon_address(a.address) = public.mc_canon_address(_addr)
    )
    OR EXISTS (
      SELECT 1 FROM public.org_members m
      JOIN public.org_domains d ON d.org_id = m.org_id AND d.status = 'active'
      WHERE m.user_id = _user AND m.status = 'active'
        AND lower(m.address) = lower(trim(_addr))
        AND d.domain = split_part(lower(trim(_addr)), '@', 2)
    )
  )
$$;
REVOKE ALL ON FUNCTION private.owns_sender_address(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.owns_sender_address(uuid, text) TO service_role;

ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS copied_from_message_id uuid;
COMMENT ON COLUMN public.messages.copied_from_message_id IS 'Server-written provenance: the real message a shared-alias Sent copy was made from.';
CREATE INDEX IF NOT EXISTS messages_copied_from_idx ON public.messages (copied_from_message_id) WHERE copied_from_message_id IS NOT NULL;

CREATE OR REPLACE FUNCTION private.enforce_message_sender_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  -- Server-side writers (inbound mail, shared copies, auto-replies) are verified in code.
  IF current_setting('role', true) = 'service_role' OR (SELECT auth.uid()) IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.copied_from_message_id IS NOT NULL THEN
    RAISE EXCEPTION 'Campo riservato al server';
  END IF;
  -- Mail imported into one's own mailbox keeps its original sender and never leaves it.
  IF NEW.recipient_id IS NOT DISTINCT FROM NEW.sender_id AND NEW.external_address IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.sender_id IS NULL OR NOT private.owns_sender_address(NEW.sender_id, NEW.sender_email) THEN
    RAISE EXCEPTION 'Mittente non autorizzato per questo account';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.enforce_message_sender_identity() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.enforce_message_sender_identity() TO service_role;

DROP TRIGGER IF EXISTS enforce_message_sender_identity ON public.messages;
CREATE TRIGGER enforce_message_sender_identity
BEFORE INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION private.enforce_message_sender_identity();

CREATE OR REPLACE FUNCTION private.messages_protect_content()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR current_user = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.recipient_id IS DISTINCT FROM OLD.recipient_id
     OR NEW.sender_email IS DISTINCT FROM OLD.sender_email
     OR NEW.recipient_email IS DISTINCT FROM OLD.recipient_email
     OR NEW.external_address IS DISTINCT FROM OLD.external_address
     OR NEW.direction IS DISTINCT FROM OLD.direction
     OR NEW.is_encrypted IS DISTINCT FROM OLD.is_encrypted
     OR NEW.iv IS DISTINCT FROM OLD.iv
     OR NEW.ciphertext IS DISTINCT FROM OLD.ciphertext
     OR NEW.encrypted_aes_key IS DISTINCT FROM OLD.encrypted_aes_key
     OR NEW.key_id IS DISTINCT FROM OLD.key_id
     OR NEW.sender_iv IS DISTINCT FROM OLD.sender_iv
     OR NEW.sender_ciphertext IS DISTINCT FROM OLD.sender_ciphertext
     OR NEW.sender_encrypted_aes_key IS DISTINCT FROM OLD.sender_encrypted_aes_key
     OR NEW.sender_key_id IS DISTINCT FROM OLD.sender_key_id
     OR NEW.plain_subject IS DISTINCT FROM OLD.plain_subject
     OR NEW.plain_body IS DISTINCT FROM OLD.plain_body
     OR NEW.has_attachments IS DISTINCT FROM OLD.has_attachments
     OR NEW.in_reply_to IS DISTINCT FROM OLD.in_reply_to
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.copied_from_message_id IS DISTINCT FROM OLD.copied_from_message_id
  THEN
    RAISE EXCEPTION 'Il contenuto di un messaggio inviato non puo essere modificato';
  END IF;

  -- La classificazione spam appartiene a chi riceve: il mittente non la decide.
  IF (NEW.is_spam IS DISTINCT FROM OLD.is_spam
      OR NEW.spam_score IS DISTINCT FROM OLD.spam_score
      OR NEW.spam_reason IS DISTINCT FROM OLD.spam_reason)
     AND (SELECT auth.uid()) IS DISTINCT FROM OLD.recipient_id
  THEN
    RAISE EXCEPTION 'Solo il destinatario puo cambiare la classificazione spam';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog'
AS $$
  SELECT (auth.role() = 'service_role' OR (_user_id = auth.uid() AND public.is_mfa_session_verified())) AND EXISTS (
    SELECT 1 FROM public.org_members WHERE user_id = _user_id AND org_id = _org_id AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $$
  SELECT NOT private.is_account_suspended(_user_id)
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;