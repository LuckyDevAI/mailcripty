-- 1. Ruoli e aziende: un account sospeso perde subito i poteri.
CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT NOT private.is_account_suspended(_user_id)
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(_user_id uuid, _org_id uuid, _role public.org_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog' AS $$
  SELECT (auth.role() = 'service_role' OR (_user_id = auth.uid() AND public.is_mfa_session_verified()))
    AND NOT private.is_account_suspended(_user_id)
    AND EXISTS (
      SELECT 1 FROM public.org_members WHERE user_id = _user_id AND org_id = _org_id AND role = _role AND status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(_user_id uuid, _org_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog' AS $$
  SELECT (auth.role() = 'service_role' OR (_user_id = auth.uid() AND public.is_mfa_session_verified()))
    AND NOT private.is_account_suspended(_user_id)
    AND EXISTS (
      SELECT 1 FROM public.org_members WHERE user_id = _user_id AND org_id = _org_id AND status = 'active'
    );
$$;

-- 2. Dati personali e aziendali: blocco per gli account sospesi.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['spam_filter_state','user_settings','drafts','mail_signatures','contacts','calendar_events',
    'mail_rules','attachments','organizations','org_domains','org_members'] LOOP
    EXECUTE format('CREATE POLICY require_active_account ON public.%I AS RESTRICTIVE FOR ALL TO authenticated
      USING ((SELECT NOT private.is_account_suspended((SELECT auth.uid()))))
      WITH CHECK ((SELECT NOT private.is_account_suspended((SELECT auth.uid()))))', t);
  END LOOP;
END $$;

CREATE POLICY attachments_require_active_account ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated
  USING (bucket_id <> 'attachments' OR (SELECT NOT private.is_account_suspended((SELECT auth.uid()))))
  WITH CHECK (bucket_id <> 'attachments' OR (SELECT NOT private.is_account_suspended((SELECT auth.uid()))));

-- 3. Chat: l'orario lo decide il server.
CREATE FUNCTION private.chat_messages_server_time()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  NEW.created_at := now();
  NEW.read_at := NULL;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.chat_messages_server_time() FROM PUBLIC;
CREATE TRIGGER chat_messages_server_time BEFORE INSERT ON public.chat_messages
  FOR EACH ROW EXECUTE FUNCTION private.chat_messages_server_time();

-- 4. Email: lo stato "letto" appartiene al destinatario.
CREATE FUNCTION private.messages_protect_read_state()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR (SELECT auth.uid()) IS NULL
     OR NEW.recipient_id IS NULL OR NEW.recipient_id = (SELECT auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.read_at := NULL;
  ELSIF NEW.read_at IS DISTINCT FROM OLD.read_at THEN
    RAISE EXCEPTION 'Solo il destinatario puo cambiare lo stato di lettura';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.messages_protect_read_state() FROM PUBLIC;
CREATE TRIGGER messages_protect_read_state BEFORE INSERT OR UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION private.messages_protect_read_state();

-- 5. Aziende: un membro diventa attivo solo se ha confermato la propria email.
CREATE FUNCTION private.org_members_require_confirmed_email()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF coalesce(current_setting('role', true), '') NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND (NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.org_id IS DISTINCT FROM OLD.org_id) THEN
    RAISE EXCEPTION 'Account e azienda di un membro non sono modificabili';
  END IF;
  IF NEW.status = 'active' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'active')
     AND NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = NEW.user_id AND u.email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Account non verificato: il titolare deve confermare la propria email.';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.org_members_require_confirmed_email() FROM PUBLIC;
CREATE TRIGGER org_members_require_confirmed_email BEFORE INSERT OR UPDATE ON public.org_members
  FOR EACH ROW EXECUTE FUNCTION private.org_members_require_confirmed_email();

-- 6. Allegati: programmi e script bloccati anche scrivendo direttamente i dati.
CREATE FUNCTION private.attachments_block_executables()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF coalesce(current_setting('role', true), '') NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.filename IS NOT DISTINCT FROM OLD.filename AND NEW.mime_type IS NOT DISTINCT FROM OLD.mime_type THEN
    RETURN NEW;
  END IF;
  IF regexp_replace(NEW.filename, '[.[:space:]]+$', '') ~* '\.(exe|scr|com|bat|cmd|pif|msi|msp|cpl|vbs|vbe|js|jse|wsf|wsh|hta|ps1|psm1|jar|lnk|reg|dll|sys|apk|app|dmg|pkg|iso|img|vhd|vhdx|chm|scf|application|gadget|msc|appx|msix)$'
     OR NEW.mime_type ~* '(x-msdownload|x-msdos-program|x-ms-installer|x-executable|x-sh|x-bat|portable-executable|java-archive|x-ms-shortcut|android\.package-archive|hta)' THEN
    RAISE EXCEPTION 'Tipo di file bloccato per sicurezza';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.attachments_block_executables() FROM PUBLIC;
CREATE TRIGGER attachments_block_executables BEFORE INSERT OR UPDATE ON public.attachments
  FOR EACH ROW EXECUTE FUNCTION private.attachments_block_executables();

-- 7. Alias condivisi: chi viene rimosso non legge più la posta ricevuta tramite l'alias.
-- I messaggi non vengono cancellati: tornano visibili se l'alias viene riassegnato.
CREATE TABLE private.shared_alias_revocations (
  manager_id uuid NOT NULL,
  address text NOT NULL,
  assigned_from timestamptz NOT NULL,
  revoked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (manager_id, address)
);
ALTER TABLE private.shared_alias_revocations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.shared_alias_revocations FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.record_shared_alias_revocation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  -- Dall'assegnazione tolta, oppure da tutte quelle di un alias che viene eliminato.
  INSERT INTO private.shared_alias_revocations AS r (manager_id, address, assigned_from)
  SELECT s.manager_id, public.mc_canon_address(a.address), s.created_at
  FROM public.shared_alias_assignments s JOIN public.user_aliases a ON a.id = s.alias_id
  WHERE CASE WHEN TG_TABLE_NAME = 'user_aliases' THEN a.id = OLD.id ELSE s.id = OLD.id END
  ON CONFLICT (manager_id, address) DO UPDATE
    SET assigned_from = least(r.assigned_from, EXCLUDED.assigned_from), revoked_at = now();
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION private.record_shared_alias_revocation() FROM PUBLIC;
CREATE TRIGGER record_shared_alias_revocation BEFORE DELETE ON public.shared_alias_assignments
  FOR EACH ROW EXECUTE FUNCTION private.record_shared_alias_revocation();
CREATE TRIGGER record_shared_alias_revocation BEFORE DELETE ON public.user_aliases
  FOR EACH ROW EXECUTE FUNCTION private.record_shared_alias_revocation();

CREATE FUNCTION private.has_revoked_shared_aliases()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM private.shared_alias_revocations WHERE manager_id = auth.uid())
$$;

CREATE FUNCTION private.is_revoked_shared_mail(_sender uuid, _recipient uuid, _sender_email text, _recipient_email text, _created_at timestamptz)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM private.shared_alias_revocations r
    WHERE r.manager_id = auth.uid()
      AND _created_at BETWEEN r.assigned_from AND r.revoked_at + interval '5 minutes'
      AND ((_recipient = r.manager_id AND public.mc_canon_address(_recipient_email) = r.address)
        OR (_sender = r.manager_id AND public.mc_canon_address(_sender_email) = r.address))
      AND NOT EXISTS (
        SELECT 1 FROM public.shared_alias_assignments s JOIN public.user_aliases a ON a.id = s.alias_id
        WHERE s.manager_id = r.manager_id AND public.mc_canon_address(a.address) = r.address
      )
  )
$$;

CREATE FUNCTION private.is_revoked_shared_attachment(_message_id uuid, _path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.messages m
    WHERE (m.id = _message_id OR (_path IS NOT NULL AND m.id IN (SELECT a.message_id FROM public.attachments a WHERE a.storage_path = _path)))
      AND private.is_revoked_shared_mail(m.sender_id, m.recipient_id, m.sender_email, m.recipient_email, m.created_at)
  )
$$;
REVOKE ALL ON FUNCTION private.has_revoked_shared_aliases() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_revoked_shared_mail(uuid, uuid, text, text, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_revoked_shared_attachment(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_revoked_shared_aliases() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_revoked_shared_mail(uuid, uuid, text, text, timestamptz) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_revoked_shared_attachment(uuid, text) TO authenticated, service_role;

CREATE POLICY hide_revoked_shared_mail ON public.messages AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT (SELECT private.has_revoked_shared_aliases())
    OR NOT private.is_revoked_shared_mail(sender_id, recipient_id, sender_email, recipient_email, created_at));
CREATE POLICY hide_revoked_shared_attachments ON public.attachments AS RESTRICTIVE FOR SELECT TO authenticated
  USING (NOT (SELECT private.has_revoked_shared_aliases()) OR NOT private.is_revoked_shared_attachment(message_id, NULL));
CREATE POLICY hide_revoked_shared_attachment_files ON storage.objects AS RESTRICTIVE FOR SELECT TO authenticated
  USING (bucket_id <> 'attachments' OR NOT (SELECT private.has_revoked_shared_aliases())
    OR NOT private.is_revoked_shared_attachment(NULL, name));
