CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

CREATE OR REPLACE FUNCTION private.is_account_suspended(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE((
    SELECT am.suspended
    FROM public.account_moderation AS am
    WHERE am.user_id = _user_id
  ), false)
$$;

CREATE OR REPLACE FUNCTION private.is_mail_blocked(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE((
    SELECT am.suspended OR am.mail_frozen
    FROM public.account_moderation AS am
    WHERE am.user_id = _user_id
  ), false)
$$;

REVOKE ALL ON FUNCTION private.is_account_suspended(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.is_mail_blocked(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_account_suspended(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION private.is_mail_blocked(uuid) TO service_role;

CREATE OR REPLACE FUNCTION private.enforce_account_moderation_messages()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.sender_id IS NOT NULL AND private.is_mail_blocked(NEW.sender_id) THEN
    RAISE EXCEPTION 'Account sospeso o posta congelata: invio non consentito';
  END IF;
  IF NEW.recipient_id IS NOT NULL AND private.is_mail_blocked(NEW.recipient_id) THEN
    RAISE EXCEPTION 'Account sospeso o posta congelata: ricezione non consentita';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.enforce_account_moderation_secure_threads()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF private.is_mail_blocked(NEW.sender_id) THEN
    RAISE EXCEPTION 'Account sospeso o posta congelata: invio non consentito';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.enforce_account_moderation_messages() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.enforce_account_moderation_secure_threads() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.enforce_account_moderation_messages() TO service_role;
GRANT EXECUTE ON FUNCTION private.enforce_account_moderation_secure_threads() TO service_role;

DROP TRIGGER IF EXISTS enforce_moderation_on_messages ON public.messages;
CREATE TRIGGER enforce_moderation_on_messages
BEFORE INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION private.enforce_account_moderation_messages();

DROP TRIGGER IF EXISTS enforce_moderation_on_secure_threads ON public.secure_threads;
CREATE TRIGGER enforce_moderation_on_secure_threads
BEFORE INSERT ON public.secure_threads
FOR EACH ROW EXECUTE FUNCTION private.enforce_account_moderation_secure_threads();

DROP POLICY IF EXISTS "Participants can read messages" ON public.messages;
CREATE POLICY "Participants can read messages"
ON public.messages FOR SELECT TO authenticated
USING (
  NOT private.is_account_suspended(auth.uid())
  AND (auth.uid() = sender_id OR auth.uid() = recipient_id)
);

DROP POLICY IF EXISTS "Users send own messages" ON public.messages;
CREATE POLICY "Users send own messages"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND NOT private.is_mail_blocked(auth.uid())
  AND (recipient_id IS NULL OR NOT private.is_mail_blocked(recipient_id))
);

DROP POLICY IF EXISTS "Recipient can mark read" ON public.messages;
CREATE POLICY "Recipient can mark read"
ON public.messages FOR UPDATE TO authenticated
USING (auth.uid() = recipient_id AND NOT private.is_account_suspended(auth.uid()))
WITH CHECK (auth.uid() = recipient_id AND NOT private.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Senders update own messages" ON public.messages;
CREATE POLICY "Senders update own messages"
ON public.messages FOR UPDATE TO authenticated
USING (auth.uid() = sender_id AND NOT private.is_account_suspended(auth.uid()))
WITH CHECK (auth.uid() = sender_id AND NOT private.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Participants can delete messages" ON public.messages;
CREATE POLICY "Participants can delete messages"
ON public.messages FOR DELETE TO authenticated
USING (
  NOT private.is_account_suspended(auth.uid())
  AND (auth.uid() = sender_id OR auth.uid() = recipient_id)
);

DROP POLICY IF EXISTS "Senders view their secure threads" ON public.secure_threads;
CREATE POLICY "Senders view their secure threads"
ON public.secure_threads FOR SELECT TO authenticated
USING (auth.uid() = sender_id AND NOT private.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Senders delete their secure threads" ON public.secure_threads;
CREATE POLICY "Senders delete their secure threads"
ON public.secure_threads FOR DELETE TO authenticated
USING (auth.uid() = sender_id AND NOT private.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Senders view their secure messages" ON public.secure_messages;
CREATE POLICY "Senders view their secure messages"
ON public.secure_messages FOR SELECT TO authenticated
USING (
  NOT private.is_account_suspended(auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.secure_threads AS t
    WHERE t.id = secure_messages.thread_id AND t.sender_id = auth.uid()
  )
);

DROP FUNCTION IF EXISTS public.is_account_blocked(uuid);
DROP FUNCTION IF EXISTS public.is_account_suspended(uuid);
DROP FUNCTION IF EXISTS public.is_mail_blocked(uuid);
DROP FUNCTION IF EXISTS public.enforce_account_moderation_messages();
DROP FUNCTION IF EXISTS public.enforce_account_moderation_secure_threads();