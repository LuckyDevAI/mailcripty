CREATE OR REPLACE FUNCTION private.attachments_validate_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF coalesce(current_setting('role',true),'') NOT IN ('authenticated','anon') THEN RETURN NEW; END IF;
 IF NEW.owner_id IS DISTINCT FROM auth.uid() OR NEW.message_id IS NULL OR NOT EXISTS (
 SELECT 1 FROM public.messages m WHERE m.id=NEW.message_id AND m.sender_id=auth.uid() AND m.sender_purged_at IS NULL AND m.recipient_id IS NOT DISTINCT FROM NEW.recipient_id
 ) THEN RAISE EXCEPTION 'Messaggio non autorizzato per questo allegato'; END IF;
 IF TG_OP='UPDATE' AND (NEW.message_id IS DISTINCT FROM OLD.message_id OR NEW.recipient_id IS DISTINCT FROM OLD.recipient_id) THEN RAISE EXCEPTION 'Messaggio e destinatario non modificabili'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.attachments_validate_message() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER attachments_validate_message BEFORE INSERT OR UPDATE ON public.attachments FOR EACH ROW EXECUTE FUNCTION private.attachments_validate_message();
ALTER POLICY "Participants read attachment files" ON storage.objects USING (bucket_id='attachments' AND EXISTS (SELECT 1 FROM public.attachments a WHERE a.storage_path=storage.objects.name AND (a.owner_id=auth.uid() OR a.recipient_id=auth.uid())));
CREATE POLICY hide_unsent_recipient_mail ON public.messages AS RESTRICTIVE FOR SELECT TO authenticated USING (sender_id=auth.uid() OR status='sent');
CREATE POLICY hide_unsent_recipient_attachments ON public.attachments AS RESTRICTIVE FOR SELECT TO authenticated USING (message_id IS NULL OR EXISTS (SELECT 1 FROM public.messages m WHERE m.id=message_id));
ALTER POLICY "org members can view their organization" ON public.organizations USING (public.is_org_member(auth.uid(),id));
ALTER POLICY "org admins can update their organization" ON public.organizations USING (public.has_org_role(auth.uid(),id,'org_admin')) WITH CHECK (public.has_org_role(auth.uid(),id,'org_admin'));
CREATE OR REPLACE FUNCTION private.organizations_protect_owner() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF coalesce(current_setting('role',true),'') IN ('authenticated','anon') AND NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id THEN RAISE EXCEPTION 'La proprietà aziendale non è modificabile direttamente'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.organizations_protect_owner() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER organizations_protect_owner BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION private.organizations_protect_owner();
DROP POLICY "Admins read all profiles" ON public.profiles;
REVOKE SELECT ON public.account_deletion_logs FROM authenticated, anon;
GRANT SELECT (id,user_id,email,status,ip,user_agent,created_at) ON public.account_deletion_logs TO authenticated;
CREATE OR REPLACE FUNCTION private.mail_rules_validate_folder() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NEW.folder_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.mail_folders f WHERE f.id=NEW.folder_id AND f.user_id=NEW.user_id) THEN RAISE EXCEPTION 'La cartella deve appartenere al titolare della regola'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.mail_rules_validate_folder() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER mail_rules_validate_folder BEFORE INSERT OR UPDATE ON public.mail_rules FOR EACH ROW EXECUTE FUNCTION private.mail_rules_validate_folder();