CREATE OR REPLACE FUNCTION public.is_account_suspended(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_moderation
    WHERE user_id = _user_id AND suspended
  )
$$;

CREATE OR REPLACE FUNCTION public.is_mail_blocked(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_moderation
    WHERE user_id = _user_id AND (suspended OR mail_frozen)
  )
$$;

CREATE OR REPLACE FUNCTION public.is_account_blocked(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_mail_blocked(_user_id)
$$;

REVOKE ALL ON FUNCTION public.is_account_suspended(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_mail_blocked(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_account_blocked(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_account_suspended(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_mail_blocked(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_account_blocked(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.enforce_account_moderation_messages()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.sender_id IS NOT NULL AND public.is_mail_blocked(NEW.sender_id) THEN
    RAISE EXCEPTION 'Account sospeso o posta congelata: invio non consentito'
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.recipient_id IS NOT NULL AND public.is_mail_blocked(NEW.recipient_id) THEN
    RAISE EXCEPTION 'Casella del destinatario sospesa o congelata: consegna non consentita'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_account_moderation_secure_threads()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.sender_id IS NOT NULL AND public.is_mail_blocked(NEW.sender_id) THEN
    RAISE EXCEPTION 'Account sospeso o posta congelata: invio non consentito'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_account_moderation_messages() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_account_moderation_secure_threads() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Participants can read messages" ON public.messages;
CREATE POLICY "Participants can read messages" ON public.messages
  FOR SELECT TO authenticated
  USING (
    NOT public.is_account_suspended(auth.uid())
    AND (auth.uid() = sender_id OR auth.uid() = recipient_id)
  );

DROP POLICY IF EXISTS "Users send own messages" ON public.messages;
CREATE POLICY "Users send own messages" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT public.is_mail_blocked(auth.uid())
    AND (recipient_id IS NULL OR NOT public.is_mail_blocked(recipient_id))
  );

DROP POLICY IF EXISTS "Recipient can mark read" ON public.messages;
CREATE POLICY "Recipient can mark read" ON public.messages
  FOR UPDATE TO authenticated
  USING (auth.uid() = recipient_id AND NOT public.is_account_suspended(auth.uid()))
  WITH CHECK (auth.uid() = recipient_id AND NOT public.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Senders update own messages" ON public.messages;
CREATE POLICY "Senders update own messages" ON public.messages
  FOR UPDATE TO authenticated
  USING (auth.uid() = sender_id AND NOT public.is_account_suspended(auth.uid()))
  WITH CHECK (auth.uid() = sender_id AND NOT public.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Participants can delete messages" ON public.messages;
CREATE POLICY "Participants can delete messages" ON public.messages
  FOR DELETE TO authenticated
  USING (
    NOT public.is_account_suspended(auth.uid())
    AND (auth.uid() = sender_id OR auth.uid() = recipient_id)
  );

DROP POLICY IF EXISTS "Senders view their secure threads" ON public.secure_threads;
CREATE POLICY "Senders view their secure threads"
  ON public.secure_threads FOR SELECT TO authenticated
  USING (auth.uid() = sender_id AND NOT public.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Senders delete their secure threads" ON public.secure_threads;
CREATE POLICY "Senders delete their secure threads"
  ON public.secure_threads FOR DELETE TO authenticated
  USING (auth.uid() = sender_id AND NOT public.is_account_suspended(auth.uid()));

DROP POLICY IF EXISTS "Senders view their secure messages" ON public.secure_messages;
CREATE POLICY "Senders view their secure messages"
  ON public.secure_messages FOR SELECT TO authenticated
  USING (
    NOT public.is_account_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.secure_threads t
      WHERE t.id = secure_messages.thread_id AND t.sender_id = auth.uid()
    )
  );