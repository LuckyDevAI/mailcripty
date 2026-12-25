ALTER TABLE public.messages ADD COLUMN send_hold_reason text
  CHECK (send_hold_reason IN ('account_suspended', 'recipient_unavailable', 'external_paused', 'sender_not_owned'));

COMMENT ON COLUMN public.messages.send_hold_reason IS 'Why a scheduled message has not been sent yet (or was blocked). Set only by the scheduled-mail job, cleared when the message is sent; shown to the author.';

CREATE OR REPLACE FUNCTION private.enforce_message_sender_identity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- Server-side writers (inbound mail, shared copies, auto-replies) are verified in code.
  IF current_setting('role', true) = 'service_role' OR (SELECT auth.uid()) IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.copied_from_message_id IS NOT NULL OR NEW.inbound_dedup_key IS NOT NULL OR NEW.send_hold_reason IS NOT NULL THEN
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
$function$;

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
     OR NEW.copied_from_message_id IS DISTINCT FROM OLD.copied_from_message_id
     OR NEW.inbound_dedup_key IS DISTINCT FROM OLD.inbound_dedup_key
     OR NEW.inbound_completed_at IS DISTINCT FROM OLD.inbound_completed_at
     OR NEW.send_hold_reason IS DISTINCT FROM OLD.send_hold_reason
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