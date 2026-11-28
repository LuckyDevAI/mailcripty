CREATE TABLE public.chat_identities (
  user_id uuid PRIMARY KEY,
  chat_id text NOT NULL UNIQUE DEFAULT ('05' || replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')),
  discoverable_by_email boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.chat_identities TO authenticated;
GRANT ALL ON public.chat_identities TO service_role;
ALTER TABLE public.chat_identities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own identity read" ON public.chat_identities FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own identity update" ON public.chat_identities FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "chat identities mfa" ON public.chat_identities AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_mfa_session_verified()) WITH CHECK (public.is_mfa_session_verified());
REVOKE UPDATE ON public.chat_identities FROM authenticated;
GRANT UPDATE (discoverable_by_email) ON public.chat_identities TO authenticated;

CREATE TABLE public.chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL,
  user_b uuid NOT NULL,
  label_for_a text NOT NULL,
  label_for_b text NOT NULL,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_a < user_b),
  UNIQUE (user_a, user_b)
);
GRANT SELECT ON public.chat_conversations TO authenticated;
GRANT ALL ON public.chat_conversations TO service_role;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants read" ON public.chat_conversations FOR SELECT TO authenticated USING (auth.uid() IN (user_a, user_b));
CREATE POLICY "conversations mfa" ON public.chat_conversations AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_mfa_session_verified());

CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  iv text NOT NULL,
  ciphertext text NOT NULL,
  key_for_recipient text NOT NULL,
  key_for_sender text NOT NULL,
  expires_at timestamptz,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(ciphertext) <= 40000)
);
CREATE INDEX chat_messages_conv_idx ON public.chat_messages (conversation_id, created_at);
CREATE INDEX chat_messages_recipient_idx ON public.chat_messages (recipient_id) WHERE read_at IS NULL;
GRANT SELECT, INSERT, DELETE ON public.chat_messages TO authenticated;
GRANT UPDATE (read_at) ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants read messages" ON public.chat_messages FOR SELECT TO authenticated
  USING (auth.uid() IN (sender_id, recipient_id) AND (expires_at IS NULL OR expires_at > now()));
CREATE POLICY "send in own conversation" ON public.chat_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.chat_conversations c WHERE c.id = conversation_id
      AND ((c.user_a = auth.uid() AND c.user_b = recipient_id) OR (c.user_b = auth.uid() AND c.user_a = recipient_id))));
CREATE POLICY "recipient marks read" ON public.chat_messages FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid()) WITH CHECK (recipient_id = auth.uid());
CREATE POLICY "participants delete" ON public.chat_messages FOR DELETE TO authenticated USING (auth.uid() IN (sender_id, recipient_id));
CREATE POLICY "messages mfa" ON public.chat_messages AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.is_mfa_session_verified()) WITH CHECK (public.is_mfa_session_verified());

CREATE OR REPLACE FUNCTION public.chat_touch_conversation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.chat_conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  RETURN NEW;
END $$;
CREATE TRIGGER chat_messages_touch AFTER INSERT ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION public.chat_touch_conversation();

-- Identità del chiamante (creata se manca)
CREATE OR REPLACE FUNCTION public.my_chat_identity()
RETURNS TABLE(chat_id text, discoverable_by_email boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_mfa_session_verified() THEN RAISE EXCEPTION 'not allowed'; END IF;
  INSERT INTO public.chat_identities(user_id) VALUES (auth.uid()) ON CONFLICT DO NOTHING;
  RETURN QUERY SELECT i.chat_id, i.discoverable_by_email FROM public.chat_identities i WHERE i.user_id = auth.uid();
END $$;

-- Avvia (o riapre) una conversazione da email o Chat ID
CREATE OR REPLACE FUNCTION public.start_chat(_query text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  q text := lower(btrim(coalesce(_query,'')));
  peer uuid;
  my_cid text; peer_cid text;
  a uuid; b uuid; la text; lb text; conv uuid;
BEGIN
  IF me IS NULL OR NOT public.is_mfa_session_verified() THEN RAISE EXCEPTION 'not allowed'; END IF;
  INSERT INTO public.chat_identities(user_id) VALUES (me) ON CONFLICT DO NOTHING;
  IF q ~ '^05[0-9a-f]{64}$' THEN
    SELECT user_id INTO peer FROM public.chat_identities WHERE chat_id = q;
  ELSIF q ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    peer := public.resolve_inbound_recipient(q);
    IF peer IS NOT NULL THEN
      INSERT INTO public.chat_identities(user_id) VALUES (peer) ON CONFLICT DO NOTHING;
      IF NOT (SELECT discoverable_by_email FROM public.chat_identities WHERE user_id = peer) THEN peer := NULL; END IF;
    END IF;
  ELSE
    RAISE EXCEPTION 'invalid';
  END IF;
  IF peer IS NULL OR peer = me THEN RAISE EXCEPTION 'not_found'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = peer AND public_key_jwk IS NOT NULL) THEN RAISE EXCEPTION 'not_found'; END IF;
  SELECT chat_id INTO my_cid FROM public.chat_identities WHERE user_id = me;
  SELECT chat_id INTO peer_cid FROM public.chat_identities WHERE user_id = peer;
  IF me < peer THEN a := me; b := peer; la := q; lb := my_cid; ELSE a := peer; b := me; la := my_cid; lb := q; END IF;
  INSERT INTO public.chat_conversations(user_a, user_b, label_for_a, label_for_b) VALUES (a, b, la, lb)
    ON CONFLICT (user_a, user_b) DO UPDATE SET user_a = EXCLUDED.user_a RETURNING id INTO conv;
  RETURN conv;
END $$;

-- Chiave pubblica dell'altro partecipante
CREATE OR REPLACE FUNCTION public.chat_peer_key(_conversation uuid)
RETURNS TABLE(peer_id uuid, public_key_jwk text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.public_key_jwk FROM public.chat_conversations c
  JOIN public.profiles p ON p.id = CASE WHEN c.user_a = auth.uid() THEN c.user_b ELSE c.user_a END
  WHERE c.id = _conversation AND auth.uid() IN (c.user_a, c.user_b) AND public.is_mfa_session_verified();
$$;

REVOKE ALL ON FUNCTION public.my_chat_identity() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.start_chat(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.chat_peer_key(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.chat_touch_conversation() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.my_chat_identity() TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_chat(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.chat_peer_key(uuid) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;