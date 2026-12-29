-- Il distacco del mittente avviene solo dentro l'eliminazione dell'account (trigger annidato, nessun utente in sessione).
DO $do$
DECLARE def text := pg_get_functiondef('private.messages_protect_content()'::regprocedure); patched text;
BEGIN
  patched := replace(def, $a$  IF NEW.sender_id IS DISTINCT FROM OLD.sender_id
$a$, $b$  -- Eliminazione dell'account mittente: la copia consegnata resta al destinatario.
  IF pg_trigger_depth() > 1 AND (SELECT auth.uid()) IS NULL
     AND OLD.sender_id IS NOT NULL AND NEW.sender_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.sender_id IS DISTINCT FROM OLD.sender_id
$b$);
  IF patched = def THEN RAISE EXCEPTION 'messages_protect_content non aggiornata'; END IF;
  EXECUTE patched;
END $do$;

CREATE FUNCTION private.keep_recipient_mail_on_account_deletion()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  -- L'allegato passa al destinatario, con la sua chiave.
  UPDATE public.attachments a
  SET owner_id = m.recipient_id, key_for_sender = a.key_for_recipient
  FROM public.messages m
  WHERE m.id = a.message_id AND a.owner_id = OLD.id AND a.recipient_id = m.recipient_id
    AND m.sender_id = OLD.id AND m.recipient_id <> OLD.id
    AND m.status = 'sent' AND m.recipient_purged_at IS NULL;

  -- Restano solo i dati della copia ricevuta: via il collegamento all'account e la copia del mittente.
  UPDATE public.messages
  SET sender_id = NULL, sender_iv = NULL, sender_ciphertext = NULL,
      sender_encrypted_aes_key = NULL, sender_key_id = NULL,
      sender_deleted_at = NULL, sender_archived_at = NULL, sender_folder_id = NULL,
      sender_is_starred = false, sender_purged_at = NULL
  WHERE sender_id = OLD.id AND recipient_id <> OLD.id
    AND status = 'sent' AND recipient_purged_at IS NULL;
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION private.keep_recipient_mail_on_account_deletion() FROM PUBLIC;
CREATE TRIGGER keep_recipient_mail_on_account_deletion BEFORE DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.keep_recipient_mail_on_account_deletion();