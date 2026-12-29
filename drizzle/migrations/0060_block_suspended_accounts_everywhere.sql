-- Una sessione aperta prima della sospensione resta valida: il blocco va fatto sui dati.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['chat_conversations','chat_identities','chat_messages','mail_folders','user_aliases','profiles',
    'billing_profiles','mail_image_senders','mail_text_senders','shared_alias_assignments','spam_feedback','autoreply_log',
    'scheduled_send_holds','mail_openpgp_keys','gmail_access'] LOOP
    EXECUTE format('CREATE POLICY require_active_account ON public.%I AS RESTRICTIVE FOR ALL TO authenticated
      USING ((SELECT NOT private.is_account_suspended((SELECT auth.uid()))))
      WITH CHECK ((SELECT NOT private.is_account_suspended((SELECT auth.uid()))))', t);
  END LOOP;
END $$;

-- Le funzioni della chat aggirano le policy: controllano da sole la sospensione.
CREATE OR REPLACE FUNCTION public.chat_peer_key(_conversation uuid)
RETURNS TABLE(peer_id uuid, public_key_jwk text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT p.id, p.public_key_jwk FROM public.chat_conversations c
  JOIN public.profiles p ON p.id = CASE WHEN c.user_a = auth.uid() THEN c.user_b ELSE c.user_a END
  WHERE c.id = _conversation AND auth.uid() IN (c.user_a, c.user_b) AND public.is_mfa_session_verified()
    AND NOT private.is_account_suspended(auth.uid());
$function$;

CREATE OR REPLACE FUNCTION public.my_chat_identity()
RETURNS TABLE(chat_id text, discoverable_by_email boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_mfa_session_verified() OR private.is_account_suspended(auth.uid()) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  INSERT INTO public.chat_identities(user_id) VALUES (auth.uid()) ON CONFLICT DO NOTHING;
  RETURN QUERY SELECT i.chat_id, i.discoverable_by_email FROM public.chat_identities i WHERE i.user_id = auth.uid();
END $function$;

CREATE OR REPLACE FUNCTION public.start_chat(_query text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  me uuid := auth.uid();
  q text := lower(btrim(coalesce(_query,'')));
  peer uuid;
  my_cid text; peer_cid text;
  a uuid; b uuid; la text; lb text; conv uuid;
BEGIN
  IF me IS NULL OR NOT public.is_mfa_session_verified() OR private.is_account_suspended(me) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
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
END $function$;