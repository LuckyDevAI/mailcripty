-- Una email interna è una sola riga condivisa: le colonne storiche (deleted_at, archived_at, folder_id,
-- is_starred, snoozed_until) sono lo stato di chi riceve, quelle sender_* lo stato di chi invia.
ALTER TABLE public.messages
  ADD COLUMN sender_deleted_at timestamptz,
  ADD COLUMN sender_archived_at timestamptz,
  ADD COLUMN sender_folder_id uuid REFERENCES public.mail_folders(id) ON DELETE SET NULL,
  ADD COLUMN sender_is_starred boolean NOT NULL DEFAULT false,
  ADD COLUMN sender_purged_at timestamptz,
  ADD COLUMN recipient_purged_at timestamptz;
CREATE INDEX messages_sender_folder_idx ON public.messages(sender_folder_id) WHERE sender_folder_id IS NOT NULL;
CREATE INDEX messages_sender_purged_idx ON public.messages(sender_id) WHERE sender_purged_at IS NOT NULL;
CREATE INDEX messages_recipient_purged_idx ON public.messages(recipient_id) WHERE recipient_purged_at IS NOT NULL;

-- 1. Ognuno cambia solo il proprio stato.
CREATE FUNCTION private.messages_protect_participant_state()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  shared boolean := coalesce(NEW.sender_id <> NEW.recipient_id, false);
BEGIN
  -- Servizi interni, eliminazione di una cartella e trigger di eliminazione qui sotto.
  IF current_setting('role', true) = 'service_role' OR me IS NULL OR pg_trigger_depth() > 1 THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.sender_deleted_at := NULL; NEW.sender_archived_at := NULL; NEW.sender_folder_id := NULL;
    NEW.sender_is_starred := false; NEW.sender_purged_at := NULL; NEW.recipient_purged_at := NULL;
    IF shared THEN
      NEW.deleted_at := NULL; NEW.archived_at := NULL; NEW.folder_id := NULL;
      NEW.is_starred := false; NEW.snoozed_until := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.sender_purged_at IS DISTINCT FROM OLD.sender_purged_at
     OR NEW.recipient_purged_at IS DISTINCT FROM OLD.recipient_purged_at THEN
    RAISE EXCEPTION 'Stato di eliminazione non modificabile';
  END IF;
  IF (NEW.sender_deleted_at IS DISTINCT FROM OLD.sender_deleted_at
      OR NEW.sender_archived_at IS DISTINCT FROM OLD.sender_archived_at
      OR NEW.sender_folder_id IS DISTINCT FROM OLD.sender_folder_id
      OR NEW.sender_is_starred IS DISTINCT FROM OLD.sender_is_starred)
     AND NOT (shared AND me = OLD.sender_id) THEN
    RAISE EXCEPTION 'Solo il mittente puo organizzare la propria copia inviata';
  END IF;
  IF shared AND me IS DISTINCT FROM OLD.recipient_id
     AND (NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
      OR NEW.archived_at IS DISTINCT FROM OLD.archived_at
      OR NEW.folder_id IS DISTINCT FROM OLD.folder_id
      OR NEW.is_starred IS DISTINCT FROM OLD.is_starred
      OR NEW.snoozed_until IS DISTINCT FROM OLD.snoozed_until
      OR NEW.html_envelope IS DISTINCT FROM OLD.html_envelope
      OR (OLD.thread_id IS NOT NULL AND NEW.thread_id IS DISTINCT FROM OLD.thread_id)) THEN
    RAISE EXCEPTION 'Solo il destinatario puo organizzare o eliminare la propria copia';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.messages_protect_participant_state() FROM PUBLIC;
CREATE TRIGGER messages_protect_participant_state BEFORE INSERT OR UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION private.messages_protect_participant_state();

-- 2. L'eliminazione definitiva toglie solo la propria copia, finché l'altro conserva la sua.
CREATE FUNCTION private.messages_delete_own_copy()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE me uuid := (SELECT auth.uid());
BEGIN
  IF current_setting('role', true) = 'service_role' OR me IS NULL OR pg_trigger_depth() > 1
     OR NOT coalesce(OLD.sender_id <> OLD.recipient_id, false) THEN
    RETURN OLD;
  END IF;
  IF me = OLD.sender_id THEN
    -- Un messaggio mai partito appartiene solo a chi lo ha scritto.
    IF OLD.status <> 'sent' OR OLD.recipient_purged_at IS NOT NULL THEN RETURN OLD; END IF;
    UPDATE public.messages SET sender_purged_at = now() WHERE id = OLD.id;
    RETURN NULL;
  END IF;
  IF OLD.sender_purged_at IS NOT NULL THEN RETURN OLD; END IF;
  UPDATE public.messages SET recipient_purged_at = now() WHERE id = OLD.id;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION private.messages_delete_own_copy() FROM PUBLIC;
CREATE TRIGGER messages_delete_own_copy BEFORE DELETE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION private.messages_delete_own_copy();

-- 3. Chi ha eliminato definitivamente non vede più messaggio e allegati.
CREATE POLICY hide_purged_copy ON public.messages AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT (sender_purged_at IS NOT NULL AND sender_id = (SELECT auth.uid()))
     AND NOT (recipient_purged_at IS NOT NULL AND recipient_id = (SELECT auth.uid())));

CREATE FUNCTION private.my_purged_message_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT id FROM public.messages WHERE sender_id = auth.uid() AND sender_purged_at IS NOT NULL
  UNION ALL
  SELECT id FROM public.messages WHERE recipient_id = auth.uid() AND recipient_purged_at IS NOT NULL
$$;
REVOKE ALL ON FUNCTION private.my_purged_message_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.my_purged_message_ids() TO authenticated, service_role;
CREATE POLICY hide_purged_copy ON public.attachments AS RESTRICTIVE FOR SELECT TO authenticated
  USING (message_id IS NULL OR message_id NOT IN (SELECT private.my_purged_message_ids()));

-- 4. Gli allegati seguono il messaggio: l'app non li cancella né modifica mai direttamente.
DROP POLICY "Participants delete attachments" ON public.attachments;
DROP POLICY "Owner updates attachments" ON public.attachments;
DROP POLICY "Owner deletes attachments" ON storage.objects;

-- 5. Svuotamento automatico: ogni cestino con i tempi del suo proprietario.
CREATE OR REPLACE FUNCTION public.purge_old_trash()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE n integer;
BEGIN
  UPDATE public.messages m SET sender_purged_at = now()
  WHERE m.sender_id <> m.recipient_id AND m.sender_purged_at IS NULL
    AND m.sender_deleted_at < now() - make_interval(days => COALESCE(
      (SELECT s.trash_retention_days FROM public.user_settings s WHERE s.user_id = m.sender_id), 30));
  UPDATE public.messages m SET recipient_purged_at = now()
  WHERE m.sender_id <> m.recipient_id AND m.recipient_purged_at IS NULL
    AND m.deleted_at < now() - make_interval(days => COALESCE(
      (SELECT s.trash_retention_days FROM public.user_settings s WHERE s.user_id = m.recipient_id), 30));

  WITH doomed AS (
    SELECT m.id FROM public.messages m
    LEFT JOIN public.user_settings s ON s.user_id = COALESCE(m.recipient_id, m.sender_id)
    WHERE CASE WHEN COALESCE(m.sender_id <> m.recipient_id, false)
      THEN m.sender_purged_at IS NOT NULL AND (m.recipient_purged_at IS NOT NULL OR m.status <> 'sent')
      ELSE m.deleted_at IS NOT NULL
        AND m.deleted_at < now() - make_interval(days => COALESCE(s.trash_retention_days, 30))
      END
    LIMIT 5000
  ), da AS (
    DELETE FROM public.attachments a USING doomed d WHERE a.message_id = d.id
  )
  DELETE FROM public.messages m USING doomed d WHERE m.id = d.id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- 6. Una copia eliminata non occupa più spazio nella propria quota.
CREATE OR REPLACE FUNCTION public.storage_used_bytes(_user_id uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT (COALESCE((SELECT SUM(
 COALESCE(octet_length(ciphertext),0) + COALESCE(octet_length(encrypted_aes_key),0) +
 COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0) +
 COALESCE(octet_length(plain_subject),0) + COALESCE(octet_length(plain_body),0) +
 COALESCE(octet_length(html_envelope::text),0)
 ) FROM public.messages WHERE (sender_id = _user_id AND sender_purged_at IS NULL)
    OR (recipient_id = _user_id AND recipient_purged_at IS NULL)),0)
 + COALESCE((SELECT SUM(a.size_bytes) FROM public.attachments a WHERE (a.owner_id = _user_id OR a.recipient_id = _user_id)
    AND NOT EXISTS (SELECT 1 FROM public.messages m WHERE m.id = a.message_id
      AND ((m.sender_id = _user_id AND m.sender_purged_at IS NOT NULL)
        OR (m.recipient_id = _user_id AND m.recipient_purged_at IS NOT NULL)))),0))::bigint
$$;