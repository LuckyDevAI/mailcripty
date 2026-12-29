-- Run with mailcripty.test_user_id and mailcripty.test_peer_id set to two accounts with a mailbox.
-- The final exception ALWAYS rolls everything back: "SUSPENSION_TEST_OK" means success.
DO $$
DECLARE
 u uuid := current_setting('mailcripty.test_user_id')::uuid;
 peer uuid := current_setting('mailcripty.test_peer_id')::uuid;
 conv uuid; peer_chat text; t text; n integer; blocked boolean; missing text;
BEGIN
 -- Every table where a signed-in user can write its own rows must carry the block.
 SELECT string_agg(DISTINCT p.tablename, ', ') INTO missing FROM pg_policies p
 WHERE p.schemaname='public' AND p.permissive='PERMISSIVE' AND p.cmd<>'SELECT' AND 'authenticated'=ANY(p.roles)
   AND coalesce(p.qual,'')||coalesce(p.with_check,'') LIKE '%auth.uid()%'
   AND coalesce(p.qual,'')||coalesce(p.with_check,'') !~ 'is_account_suspended|is_mail_blocked'
   AND coalesce(p.qual,'')||coalesce(p.with_check,'') NOT LIKE '%has_role(%'
   AND NOT EXISTS (SELECT 1 FROM pg_policies g WHERE g.schemaname='public' AND g.tablename=p.tablename AND g.policyname='require_active_account');
 ASSERT missing IS NULL, 'Tables without suspension block: '||missing;

 INSERT INTO public.account_moderation(user_id,suspended) VALUES(u,false) ON CONFLICT (user_id) DO UPDATE SET suspended=false;
 INSERT INTO public.chat_identities(user_id) VALUES (u),(peer) ON CONFLICT DO NOTHING;
 SELECT chat_id INTO STRICT peer_chat FROM public.chat_identities WHERE user_id=peer;
 PERFORM set_config('request.jwt.claims',json_build_object('sub',u,'role','authenticated','aal','aal2')::text,true);
 SET LOCAL ROLE authenticated;

 -- Active account: everything keeps working.
 conv := public.start_chat(peer_chat);
 INSERT INTO public.mail_folders(user_id,name) VALUES(u,'suspension-probe');
 INSERT INTO public.chat_messages(conversation_id,sender_id,recipient_id,iv,ciphertext,key_for_recipient,key_for_sender)
 VALUES(conv,u,peer,'x','x','x','x');
 FOREACH t IN ARRAY ARRAY['chat_conversations','chat_identities','chat_messages','mail_folders','profiles'] LOOP
   EXECUTE format('SELECT count(*) FROM public.%I',t) INTO n; ASSERT n>0, 'Active account must read '||t;
 END LOOP;
 SELECT count(*) INTO n FROM public.chat_peer_key(conv); ASSERT n=1, 'Active account must read peer key';

 RESET ROLE;
 UPDATE public.account_moderation SET suspended=true WHERE user_id=u;
 SET LOCAL ROLE authenticated;

 -- Same open session, now suspended.
 FOREACH t IN ARRAY ARRAY['chat_conversations','chat_identities','chat_messages','mail_folders','user_aliases','profiles',
   'billing_profiles','mail_image_senders','mail_text_senders','shared_alias_assignments','spam_feedback','gmail_access'] LOOP
   EXECUTE format('SELECT count(*) FROM public.%I',t) INTO n; ASSERT n=0, 'Suspended account still reads '||t;
 END LOOP;
 DELETE FROM public.mail_folders WHERE user_id=u; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=0, 'Suspended account deletes folders';
 blocked:=false;
 BEGIN INSERT INTO public.mail_folders(user_id,name) VALUES(u,'suspension-probe-2');
 EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
 ASSERT blocked, 'Suspended account creates folders';
 blocked:=false;
 BEGIN INSERT INTO public.chat_messages(conversation_id,sender_id,recipient_id,iv,ciphertext,key_for_recipient,key_for_sender)
 VALUES(conv,u,peer,'x','x','x','x');
 EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
 ASSERT blocked, 'Suspended account sends chat';
 blocked:=false;
 BEGIN PERFORM public.start_chat(peer_chat); EXCEPTION WHEN raise_exception THEN blocked:=true; END;
 ASSERT blocked, 'Suspended account starts chat';
 blocked:=false;
 BEGIN PERFORM public.my_chat_identity(); EXCEPTION WHEN raise_exception THEN blocked:=true; END;
 ASSERT blocked, 'Suspended account reads Chat ID';
 SELECT count(*) INTO n FROM public.chat_peer_key(conv); ASSERT n=0, 'Suspended account reads peer key';
 SELECT count(*) INTO n FROM public.account_moderation; ASSERT n=1, 'Suspension state must stay readable';

 -- Lifting the suspension restores everything.
 RESET ROLE;
 UPDATE public.account_moderation SET suspended=false WHERE user_id=u;
 SET LOCAL ROLE authenticated;
 SELECT count(*) INTO n FROM public.mail_folders WHERE name='suspension-probe'; ASSERT n=1, 'Folders must come back';
 SELECT count(*) INTO n FROM public.chat_messages WHERE conversation_id=conv; ASSERT n>0, 'Chat must come back';
 RESET ROLE;
 RAISE EXCEPTION 'SUSPENSION_TEST_OK';
END $$;
