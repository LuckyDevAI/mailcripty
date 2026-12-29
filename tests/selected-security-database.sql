-- Privileged execution only. Every fixture change is rolled back inside the
-- subtransaction; SELECTED_SECURITY_TEST_OK is emitted only after all assertions.
DO $$
DECLARE s uuid; r uuid; se text; re text; m uuid:=gen_random_uuid(); scheduled uuid:=gen_random_uuid();
 org uuid:=gen_random_uuid(); own_folder uuid:=gen_random_uuid(); foreign_folder uuid:=gen_random_uuid();
 n integer; denied boolean;
BEGIN
 BEGIN
  SELECT p.id,p.email INTO STRICT s,se FROM public.profiles p JOIN auth.users u ON u.id=p.id WHERE u.email_confirmed_at IS NOT NULL AND p.created_at < '2026-11-06 12:15:00+00' ORDER BY p.created_at DESC LIMIT 1;
  SELECT p.id,p.email INTO STRICT r,re FROM public.profiles p JOIN auth.users u ON u.id=p.id WHERE u.email_confirmed_at IS NOT NULL AND p.id<>s AND p.created_at < '2026-11-06 12:15:00+00' ORDER BY p.created_at DESC LIMIT 1;
  INSERT INTO public.messages(id,sender_id,recipient_id,sender_email,recipient_email,direction,is_encrypted,plain_body,status)
   VALUES(m,s,r,se,re,'internal',false,'Isolated access test','sent'),(scheduled,s,r,se,re,'internal',false,'Scheduled access test','scheduled');
  INSERT INTO public.attachments(message_id,owner_id,recipient_id,storage_path,filename,iv)
   VALUES(m,s,r,s::text||'/isolated-security-test','test.txt','x'),(scheduled,s,r,s::text||'/isolated-scheduled-test','test.txt','x');
  INSERT INTO public.organizations(id,name,owner_user_id) VALUES(org,'Isolated access test',s);
  INSERT INTO public.org_domains(org_id,domain) VALUES(org,'isolated-security.invalid');
  INSERT INTO public.org_members(org_id,user_id,role,address,status) VALUES(org,s,'org_admin','sender@isolated-security.invalid','active');
  INSERT INTO public.mail_folders(id,user_id,name) VALUES(own_folder,s,'Isolated own folder'),(foreign_folder,r,'Isolated peer folder');
  DELETE FROM public.user_roles WHERE user_id=s AND role='admin';
  PERFORM set_config('request.jwt.claims',json_build_object('sub',s,'role','authenticated','aal','aal2')::text,true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.messages WHERE id=scheduled; ASSERT n=1,'Author must see scheduled mail';
  denied:=false;
  BEGIN INSERT INTO public.attachments(message_id,owner_id,recipient_id,storage_path,filename,iv) VALUES(NULL,s,r,s::text||'/fake','test.txt','x');
  EXCEPTION WHEN raise_exception THEN denied:=SQLERRM='Messaggio non autorizzato per questo allegato'; END;
  ASSERT denied,'Unbound recipient quota attack must fail';
  denied:=false;
  BEGIN INSERT INTO public.attachments(message_id,owner_id,recipient_id,storage_path,filename,iv) VALUES(m,s,s,s::text||'/fake','test.txt','x');
  EXCEPTION WHEN raise_exception THEN denied:=SQLERRM='Messaggio non autorizzato per questo allegato'; END;
  ASSERT denied,'Forged attachment recipient must fail';
  denied:=false;
  BEGIN UPDATE public.organizations SET owner_user_id=r WHERE id=org;
  EXCEPTION WHEN raise_exception THEN denied:=true; END;
  ASSERT denied,'Organization owner must be immutable';
  UPDATE public.organizations SET name='Allowed name update' WHERE id=org; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=1,'Current organization admin must retain ordinary updates';
  denied:=false;
  BEGIN INSERT INTO public.mail_rules(user_id,name,folder_id,action) VALUES(s,'Isolated rule',foreign_folder,'folder');
  EXCEPTION WHEN raise_exception THEN denied:=true; END;
  ASSERT denied,'Foreign folder must be rejected';
  INSERT INTO public.mail_rules(user_id,name,folder_id,action) VALUES(s,'Isolated rule',own_folder,'folder');
  DELETE FROM public.messages WHERE id=m;
  SELECT count(*) INTO n FROM public.attachments WHERE message_id=m; ASSERT n=0,'Purged sender must not read attachments';
  RESET ROLE;
  DELETE FROM public.org_members WHERE org_id=org AND user_id=s;
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.organizations WHERE id=org; ASSERT n=0,'Removed owner must lose organization read';
  UPDATE public.organizations SET name='Forbidden name update' WHERE id=org; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=0,'Removed owner must lose organization update';
  RESET ROLE;
  INSERT INTO public.user_roles(user_id,role) VALUES(s,'admin') ON CONFLICT DO NOTHING;
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.profiles WHERE id=r; ASSERT n=0,'Admin must not read peer protected keys';
  SELECT count(*) INTO n FROM public.profiles WHERE id=s; ASSERT n=1,'Owner must retain own profile';
  denied:=false;
  BEGIN PERFORM reason FROM public.account_deletion_logs LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
  ASSERT denied,'Admin must not read deletion reasons';
  PERFORM id,email,status,ip,user_agent,created_at FROM public.account_deletion_logs LIMIT 1;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',r,'role','authenticated','aal','aal2')::text,true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.messages WHERE id=scheduled; ASSERT n=0,'Recipient must not read scheduled mail';
  SELECT count(*) INTO n FROM public.attachments WHERE message_id=scheduled; ASSERT n=0,'Recipient must not read scheduled attachments';
  SELECT count(*) INTO n FROM public.messages WHERE id=m; ASSERT n=1,'Recipient keeps delivered copy';
  SELECT count(*) INTO n FROM public.attachments WHERE message_id=m; ASSERT n=1,'Recipient keeps delivered attachment';
  RESET ROLE;
  RAISE EXCEPTION USING ERRCODE='PZ001',MESSAGE='Rollback successful fixtures';
 EXCEPTION WHEN SQLSTATE 'PZ001' THEN RAISE NOTICE 'SELECTED_SECURITY_TEST_OK';
 END;
END $$;