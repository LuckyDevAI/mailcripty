ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS key_id text CHECK (key_id IS NULL OR key_id ~ '^[0-9a-f]{64}$'),
  ADD COLUMN IF NOT EXISTS sender_key_id text CHECK (sender_key_id IS NULL OR sender_key_id ~ '^[0-9a-f]{64}$');

ALTER TABLE public.drafts
  ADD COLUMN IF NOT EXISTS key_id text CHECK (key_id IS NULL OR key_id ~ '^[0-9a-f]{64}$');

COMMENT ON COLUMN public.messages.key_id IS 'Busta v2: SHA-256 (RFC 7638) della chiave pubblica del destinatario, legata al testo cifrato come AAD. NULL = busta a tre campi.';
COMMENT ON COLUMN public.messages.sender_key_id IS 'Busta v2 della copia in Posta inviata: SHA-256 della chiave pubblica del mittente. NULL = busta a tre campi.';
COMMENT ON COLUMN public.drafts.key_id IS 'Busta v2: SHA-256 della chiave pubblica del proprietario della bozza. NULL = busta a tre campi.';

CREATE OR REPLACE FUNCTION private.messages_protect_content()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;