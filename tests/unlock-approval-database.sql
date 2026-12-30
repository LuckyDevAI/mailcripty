-- Privileged execution only. Fixtures are rolled back; UNLOCK_APPROVAL_TEST_OK
-- is raised only after every assertion passed.
DO $$
DECLARE s uuid; r uuid; se text; re text; m uuid:=gen_random_uuid(); org uuid:=gen_random_uuid(); mem uuid;
 conv uuid:=gen_random_uuid(); sid uuid:=gen_random_uuid(); fid uuid:=gen_random_uuid(); n integer; denied boolean;
BEGIN
  SELECT p.id,p.email INTO STRICT s,se FROM public.profiles p JOIN auth.users u ON u.id=p.id
   WHERE u.email_confirmed_at IS NOT NULL AND p.created_at < '2026-11-06 12:15:00+00' ORDER BY p.created_at DESC LIMIT 1;
  SELECT p.id,p.email INTO STRICT r,re FROM public.profiles p JOIN auth.users u ON u.id=p.id
   WHERE u.email_confirmed_at IS NOT NULL AND p.id<>s AND p.created_at < '2026-11-06 12:15:00+00' ORDER BY p.created_at DESC LIMIT 1;
  DELETE FROM public.user_roles WHERE user_id=s AND role='admin';
  UPDATE public.profiles SET public_key_jwk=coalesce(public_key_jwk,'{}'), encrypted_private_key=coalesce(encrypted_private_key,'{}'::jsonb) WHERE id=s;
  INSERT INTO public.messages(id,sender_id,recipient_id,sender_email,recipient_email,direction,is_encrypted,plain_body,status)
   VALUES(m,r,s,re,se,'internal',false,'Isolated unlock test','sent');
  DELETE FROM public.chat_conversations WHERE user_a=least(s,r) AND user_b=greatest(s,r);
  INSERT INTO public.chat_conversations(id,user_a,user_b,label_for_a,label_for_b) VALUES(conv,least(s,r),greatest(s,r),'a','b');
  INSERT INTO public.organizations(id,name,owner_user_id) VALUES(org,'Isolated test',s);
  INSERT INTO public.org_domains(org_id,domain,status) VALUES(org,'isolated-unlock.invalid','active');
  INSERT INTO public.org_members(org_id,user_id,role,address,status,address_approved) VALUES(org,s,'org_admin','boss@isolated-unlock.invalid','active',true);
  INSERT INTO public.spam_feedback(id,user_id,message_id,sender_email,verdict) VALUES(fid,s,m,re,'spam');
  ASSERT NOT public.claim_spam_feedback_learning(fid),'Unreviewed report must not teach the shared filter';
  UPDATE public.spam_feedback SET review_status='rejected' WHERE id=fid;
  ASSERT NOT public.claim_spam_feedback_learning(fid),'Rejected report must not teach the shared filter';
  UPDATE public.spam_feedback SET review_status='approved' WHERE id=fid;
  ASSERT public.claim_spam_feedback_learning(fid),'Approved report must teach once';

  DELETE FROM public.vault_enforcement;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',s,'role','authenticated','aal','aal2','session_id',sid)::text,true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.messages WHERE id=m; ASSERT n=1,'Before activation the published app must keep working';
  RESET ROLE; INSERT INTO public.vault_enforcement(scope) VALUES(s::text); SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.messages WHERE id=m; ASSERT n=0,'Locked mailbox must not expose plaintext';
  SELECT total INTO n FROM public.my_mail_counts(); ASSERT n>=1,'Counters must work while locked';
  ASSERT NOT EXISTS(SELECT 1 FROM public.my_recent_mail(50,false) WHERE plain_subject IS NOT NULL),'Locked subjects must stay hidden';
  denied:=false; BEGIN INSERT INTO public.chat_messages(conversation_id,sender_id,recipient_id,iv,ciphertext,key_for_recipient,key_for_sender) VALUES(conv,s,r,'x','x','x','x');
  EXCEPTION WHEN insufficient_privilege THEN denied:=true; END; ASSERT denied,'Locked account must not chat';
  denied:=false; BEGIN UPDATE public.profiles SET public_key_jwk='{"n":"x"}' WHERE id=s; EXCEPTION WHEN raise_exception THEN denied:=true; END;
  ASSERT denied,'Key replacement must not bypass unlock';
  denied:=false; BEGIN INSERT INTO public.vault_unlock_sessions(session_id,user_id,unlocked_until) VALUES(sid,s,now()+interval '1 hour');
  EXCEPTION WHEN insufficient_privilege THEN denied:=true; END; ASSERT denied,'Caller must not write its own unlock';
  RESET ROLE; INSERT INTO public.vault_unlock_sessions(session_id,user_id,unlocked_until) VALUES(gen_random_uuid(),s,now()+interval '1 hour'); SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.messages WHERE id=m; ASSERT n=0,'Another session unlock must not count';
  RESET ROLE; INSERT INTO public.vault_unlock_sessions(session_id,user_id,unlocked_until) VALUES(sid,s,now()+interval '1 hour'); SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.messages WHERE id=m; ASSERT n=1,'Unlocked session must read';
  INSERT INTO public.chat_messages(conversation_id,sender_id,recipient_id,iv,ciphertext,key_for_recipient,key_for_sender) VALUES(conv,s,r,'x','x','x','x');
  RESET ROLE; UPDATE public.vault_unlock_sessions SET unlocked_until=now()-interval '1 second' WHERE session_id=sid; SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.messages WHERE id=m; ASSERT n=0,'Expired unlock must lock again';

  denied:=false; BEGIN UPDATE public.org_members SET address='ceo@isolated-unlock.invalid' WHERE org_id=org; EXCEPTION WHEN raise_exception THEN denied:=true; END;
  ASSERT denied,'Company admin must not take another address';
  denied:=false; BEGIN INSERT INTO public.org_members(org_id,user_id,role,address,status) VALUES(org,r,'member','ceo@isolated-unlock.invalid','active'); EXCEPTION WHEN raise_exception THEN denied:=true; END;
  ASSERT denied,'Company admin must not activate an unapproved address';
  INSERT INTO public.org_members(org_id,user_id,role,address,status,address_approved) VALUES(org,r,'member','ceo@isolated-unlock.invalid','pending',true) RETURNING id INTO mem;
  denied:=false; BEGIN UPDATE public.org_members SET status='active',address_approved=true WHERE id=mem; EXCEPTION WHEN raise_exception THEN denied:=true; END;
  ASSERT denied,'Pending address must need platform approval';
  UPDATE public.org_members SET status='suspended' WHERE user_id=s AND org_id=org; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=1,'Company admin keeps suspending members';
  RESET ROLE; UPDATE public.org_members SET status='active' WHERE user_id=s AND org_id=org;
  INSERT INTO public.user_plans(user_id,plan) VALUES(s,'pro') ON CONFLICT(user_id) DO UPDATE SET plan='pro',expires_at=NULL; SET LOCAL ROLE authenticated;
  denied:=false; BEGIN INSERT INTO public.user_aliases(user_id,address) VALUES(s,'info@isolated-unlock.invalid'); EXCEPTION WHEN raise_exception THEN denied:=SQLERRM LIKE '%amministratore di MailCripty%'; END;
  ASSERT denied,'Company alias must need the platform administrator';
  RESET ROLE; INSERT INTO public.user_roles(user_id,role) VALUES(s,'admin') ON CONFLICT DO NOTHING; SET LOCAL ROLE authenticated;
  UPDATE public.org_members SET status='active' WHERE id=mem; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=1,'Platform administrator must approve';
  RESET ROLE;
  RAISE EXCEPTION 'UNLOCK_APPROVAL_TEST_OK';
END $$;
