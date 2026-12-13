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
     OR NEW.sender_iv IS DISTINCT FROM OLD.sender_iv
     OR NEW.sender_ciphertext IS DISTINCT FROM OLD.sender_ciphertext
     OR NEW.sender_encrypted_aes_key IS DISTINCT FROM OLD.sender_encrypted_aes_key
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

-- Identità del profilo: indirizzi e data di creazione li assegna solo il server.
-- SECURITY INVOKER di proposito: dentro le funzioni riservate current_user non è "authenticated".
CREATE OR REPLACE FUNCTION private.profiles_protect_identity()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF lower(coalesce(NEW.email, '')) IS DISTINCT FROM lower(coalesce((SELECT auth.jwt()) ->> 'email', ''))
       OR NEW.mailcripty_address IS NOT NULL
    THEN
      RAISE EXCEPTION 'Gli indirizzi del profilo sono assegnati dal servizio';
    END IF;
    NEW.created_at := now();
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.mailcripty_address IS DISTINCT FROM OLD.mailcripty_address
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Gli indirizzi del profilo sono assegnati dal servizio';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS b_profiles_protect_identity ON public.profiles;
CREATE TRIGGER b_profiles_protect_identity
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.profiles_protect_identity();

-- Allegati: lo spazio conteggiato è quello reale del file caricato.
CREATE OR REPLACE FUNCTION private.attachments_protect_size()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  obj_size bigint;
BEGIN
  IF coalesce(current_setting('role', true), '') NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
       OR NEW.storage_path IS DISTINCT FROM OLD.storage_path
       OR NEW.size_bytes IS DISTINCT FROM OLD.size_bytes
    THEN
      RAISE EXCEPTION 'Dimensione, percorso e proprietario di un allegato non sono modificabili';
    END IF;
    RETURN NEW;
  END IF;

  IF split_part(NEW.storage_path, '/', 1) IS DISTINCT FROM (SELECT auth.uid())::text THEN
    RAISE EXCEPTION 'Il file allegato deve trovarsi nello spazio del proprietario';
  END IF;

  SELECT (o.metadata ->> 'size')::bigint INTO obj_size
    FROM storage.objects o
   WHERE o.bucket_id = 'attachments' AND o.name = NEW.storage_path;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'File allegato non trovato';
  END IF;

  NEW.size_bytes := greatest(coalesce(obj_size, NEW.size_bytes, 0), 0);
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS attachments_protect_size ON public.attachments;
CREATE TRIGGER attachments_protect_size
  BEFORE INSERT OR UPDATE ON public.attachments
  FOR EACH ROW EXECUTE FUNCTION private.attachments_protect_size();