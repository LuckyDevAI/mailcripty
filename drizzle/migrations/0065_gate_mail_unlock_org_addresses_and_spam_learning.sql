-- 1) Prova di sblocco della cassetta, legata alla singola sessione
CREATE TABLE public.vault_unlock_sessions (
  session_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_hash text,
  challenge_expires_at timestamptz,
  unlocked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vault_unlock_sessions_user_idx ON public.vault_unlock_sessions(user_id);
REVOKE ALL ON public.vault_unlock_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.vault_unlock_sessions TO service_role;
ALTER TABLE public.vault_unlock_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages vault unlocks" ON public.vault_unlock_sessions FOR ALL TO service_role USING (true) WITH CHECK (true);

-- scope = 'all' oppure l'id di un singolo account
CREATE TABLE public.vault_enforcement (
  scope text PRIMARY KEY,
  enabled_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.vault_enforcement FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.vault_enforcement TO service_role;
ALTER TABLE public.vault_enforcement ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages vault enforcement" ON public.vault_enforcement FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE FUNCTION private.vault_access_ok() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT NOT EXISTS (SELECT 1 FROM public.vault_enforcement e WHERE e.scope IN ('all', auth.uid()::text))
    OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid()
                   AND p.public_key_jwk IS NOT NULL AND p.encrypted_private_key IS NOT NULL)
    OR EXISTS (SELECT 1 FROM public.vault_unlock_sessions v
               WHERE v.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
                 AND v.user_id = auth.uid() AND v.unlocked_until > now())
$$;
REVOKE ALL ON FUNCTION private.vault_access_ok() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.vault_access_ok() TO authenticated, service_role;

CREATE POLICY require_unlock_for_plaintext ON public.messages AS RESTRICTIVE FOR SELECT TO authenticated
USING ((plain_subject IS NULL AND plain_body IS NULL) OR (SELECT private.vault_access_ok()));

CREATE POLICY require_unlock_to_send ON public.chat_messages AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK ((SELECT private.vault_access_ok()));

CREATE FUNCTION private.profiles_protect_vault() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF OLD.public_key_jwk IS NOT NULL AND OLD.encrypted_private_key IS NOT NULL
     AND (NEW.public_key_jwk IS DISTINCT FROM OLD.public_key_jwk OR NEW.encrypted_private_key IS NULL) THEN
    RAISE EXCEPTION 'Le chiavi di una cassetta protetta non possono essere sostituite';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER c_profiles_protect_vault BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION private.profiles_protect_vault();

-- Conteggi e intestazioni senza testi, disponibili anche a cassetta bloccata
CREATE FUNCTION private.my_visible_messages() RETURNS SETOF public.messages
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT m.* FROM public.messages m
  WHERE auth.uid() IN (m.sender_id, m.recipient_id)
    AND public.is_mfa_session_verified()
    AND NOT private.is_account_suspended(auth.uid())
    AND (m.sender_id = auth.uid() OR m.status = 'sent')
    AND NOT coalesce(m.sender_purged_at IS NOT NULL AND m.sender_id = auth.uid(), false)
    AND NOT coalesce(m.recipient_purged_at IS NOT NULL AND m.recipient_id = auth.uid(), false)
    AND NOT private.is_revoked_shared_mail(m.sender_id, m.recipient_id, m.sender_email, m.recipient_email, m.created_at)
$$;
REVOKE ALL ON FUNCTION private.my_visible_messages() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.my_mail_counts()
RETURNS TABLE(total bigint, unread_all bigint, inbox bigint, unread bigint, trash bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT count(*),
    count(*) FILTER (WHERE m.recipient_id = auth.uid() AND m.read_at IS NULL),
    count(*) FILTER (WHERE m.recipient_id = auth.uid() AND m.deleted_at IS NULL AND m.archived_at IS NULL AND NOT m.is_spam),
    count(*) FILTER (WHERE m.recipient_id = auth.uid() AND m.deleted_at IS NULL AND m.read_at IS NULL AND NOT m.is_spam),
    count(*) FILTER (WHERE m.recipient_id = auth.uid() AND m.deleted_at IS NOT NULL)
  FROM private.my_visible_messages() m
$$;
REVOKE ALL ON FUNCTION public.my_mail_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_mail_counts() TO authenticated;

CREATE FUNCTION public.my_recent_mail(_limit integer, _unread_only boolean)
RETURNS TABLE(id uuid, sender_email text, recipient_email text, created_at timestamptz, read_at timestamptz,
              is_encrypted boolean, plain_subject text, has_attachments boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT m.id, m.sender_email, m.recipient_email, m.created_at, m.read_at, m.is_encrypted,
    CASE WHEN private.vault_access_ok() THEN m.plain_subject END, m.has_attachments
  FROM private.my_visible_messages() m
  WHERE m.recipient_id = auth.uid() AND m.deleted_at IS NULL AND NOT m.is_spam
    AND (NOT coalesce(_unread_only, false) OR m.read_at IS NULL)
  ORDER BY m.created_at DESC, m.id
  LIMIT least(greatest(coalesce(_limit, 20), 1), 50)
$$;
REVOKE ALL ON FUNCTION public.my_recent_mail(integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_recent_mail(integer, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.mailbox_storage_bytes() RETURNS bigint
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  WITH mine AS MATERIALIZED (SELECT * FROM private.my_visible_messages())
  SELECT (
    coalesce((SELECT sum(
      coalesce(octet_length(ciphertext), 0) + coalesce(octet_length(encrypted_aes_key), 0) +
      coalesce(octet_length(sender_ciphertext), 0) + coalesce(octet_length(sender_encrypted_aes_key), 0) +
      coalesce(octet_length(plain_subject), 0) + coalesce(octet_length(plain_body), 0) +
      coalesce(octet_length(html_envelope::text), 0)) FROM mine), 0)
    + coalesce((SELECT sum(a.size_bytes) FROM public.attachments a
        WHERE auth.uid() IN (a.owner_id, a.recipient_id)
          AND public.is_mfa_session_verified() AND NOT private.is_account_suspended(auth.uid())
          AND (a.message_id IS NULL OR a.message_id IN (SELECT id FROM mine))), 0)
  )::bigint
$$;
REVOKE ALL ON FUNCTION public.mailbox_storage_bytes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mailbox_storage_bytes() TO authenticated, service_role;

-- 2) Indirizzi aziendali approvati dalla piattaforma
ALTER TABLE public.org_members ADD COLUMN address_approved boolean NOT NULL DEFAULT false;
UPDATE public.org_members SET address_approved = true WHERE status = 'active';

CREATE FUNCTION private.org_members_require_address_approval() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF coalesce(current_setting('role', true), '') NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF private.has_role(auth.uid(), 'admin'::public.app_role) THEN
    NEW.address_approved := NEW.status = 'active'
      OR (TG_OP = 'UPDATE' AND OLD.address_approved AND NEW.address = OLD.address);
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND lower(trim(NEW.address)) IS DISTINCT FROM lower(OLD.address) THEN
    RAISE EXCEPTION 'Solo un amministratore di MailCripty può cambiare un indirizzo aziendale';
  END IF;
  NEW.address_approved := (TG_OP = 'UPDATE' AND OLD.address_approved)
    OR EXISTS (SELECT 1 FROM auth.users u WHERE u.id = NEW.user_id AND u.email_confirmed_at IS NOT NULL
               AND lower(u.email) = lower(trim(NEW.address)));
  IF NEW.status = 'active' AND NOT NEW.address_approved THEN
    RAISE EXCEPTION 'Questo indirizzo aziendale deve essere approvato da un amministratore di MailCripty';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER z_org_members_address_approval BEFORE INSERT OR UPDATE ON public.org_members
FOR EACH ROW EXECUTE FUNCTION private.org_members_require_address_approval();

-- Stesso confine per gli alias sui domini aziendali
CREATE FUNCTION private.user_aliases_require_domain_approval() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF coalesce(current_setting('role', true), '') NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF lower(split_part(trim(NEW.address), '@', 2)) NOT IN ('mailcripty.com', 'mailcripty.eu')
     AND NOT private.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Gli alias su un dominio aziendale sono assegnati da un amministratore di MailCripty';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER z_user_aliases_domain_approval BEFORE INSERT OR UPDATE ON public.user_aliases
FOR EACH ROW EXECUTE FUNCTION private.user_aliases_require_domain_approval();

-- 3) L'antispam condiviso impara solo da segnalazioni approvate
ALTER TABLE public.spam_feedback
  ADD COLUMN review_status text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN reviewed_by uuid,
  ADD COLUMN reviewed_at timestamptz;
UPDATE public.spam_feedback SET review_status = 'approved' WHERE processed_at IS NOT NULL OR learning_started_at IS NOT NULL;
CREATE INDEX spam_feedback_review_idx ON public.spam_feedback(review_status, created_at);

CREATE OR REPLACE FUNCTION public.claim_spam_feedback_learning(_feedback_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE claimed uuid;
BEGIN
  UPDATE public.spam_feedback f SET learning_started_at = now()
  WHERE f.id = _feedback_id AND f.review_status = 'approved'
    AND f.learning_started_at IS NULL AND f.message_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.messages m WHERE m.id = f.message_id AND m.recipient_id = f.user_id
                AND lower(m.sender_email) = lower(f.sender_email))
  RETURNING f.id INTO claimed;
  RETURN claimed IS NOT NULL;
END $$;