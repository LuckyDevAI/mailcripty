-- Run as a privileged role with mailcripty.test_user_id (sender) and mailcripty.test_peer_id (recipient) set.
-- The final exception ALWAYS rolls everything back: "OWN_COPY_TEST_OK" means success.
DO $$
DECLARE
 s uuid := current_setting('mailcripty.test_user_id')::uuid;
 r uuid := current_setting('mailcripty.test_peer_id')::uuid;
 sm text; rm text; m1 uuid:=gen_random_uuid(); m2 uuid:=gen_random_uuid(); m3 uuid:=gen_random_uuid(); m4 uuid:=gen_random_uuid();
 n integer; blocked boolean; claims_s text; claims_r text;
BEGIN
 SELECT email INTO STRICT sm FROM public.profiles WHERE id=s; SELECT email INTO STRICT rm FROM public.profiles WHERE id=r;
 claims_s:=json_build_object('sub',s,'role','authenticated','aal','aal2')::text;
 claims_r:=json_build_object('sub',r,'role','authenticated','aal','aal2')::text;
 INSERT INTO public.messages(id,sender_id,recipient_id,sender_email,recipient_email,direction,is_encrypted,plain_body,status)
 SELECT id,s,r,sm,rm,'internal',false,'own copy check',st FROM (VALUES(m1,'sent'),(m2,'sent'),(m3,'scheduled'),(m4,'sent')) v(id,st);
 INSERT INTO public.attachments(message_id,owner_id,recipient_id,storage_path,filename,mime_type,size_bytes,iv) VALUES(m1,s,r,s||'/probe','a.txt','text/plain',1,'x');

 -- Sender: cannot touch the recipient's copy, may trash and delete its own.
 PERFORM set_config('request.jwt.claims',claims_s,true); SET LOCAL ROLE authenticated;
 blocked:=false; BEGIN UPDATE public.messages SET deleted_at=now() WHERE id=m1; EXCEPTION WHEN raise_exception THEN blocked:=true; END;
 ASSERT blocked,'Sender trashes the recipient copy';
 blocked:=false; BEGIN UPDATE public.messages SET archived_at=now() WHERE id=m1; EXCEPTION WHEN raise_exception THEN blocked:=true; END;
 ASSERT blocked,'Sender archives the recipient copy';
 blocked:=false; BEGIN UPDATE public.messages SET recipient_purged_at=now() WHERE id=m1; EXCEPTION WHEN raise_exception THEN blocked:=true; END;
 ASSERT blocked,'Sender purges the recipient copy';
 UPDATE public.messages SET sender_deleted_at=now(), sender_is_starred=true WHERE id=m1; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=1,'Sender must trash its own copy';
 DELETE FROM public.attachments WHERE message_id=m1; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=0,'Sender deletes attachments';
 DELETE FROM public.messages WHERE id=m1;
 SELECT count(*) INTO n FROM public.messages WHERE id=m1; ASSERT n=0,'Sender must not see its deleted copy';
 SELECT count(*) INTO n FROM public.attachments WHERE message_id=m1; ASSERT n=0,'Sender must not see deleted attachments';
 DELETE FROM public.messages WHERE id=m3;
 RESET ROLE;
 SELECT count(*) INTO n FROM public.messages WHERE id=m3; ASSERT n=0,'An unsent message must really disappear';

 -- Recipient: copy intact, not in trash, attachment readable; own actions keep working.
 PERFORM set_config('request.jwt.claims',claims_r,true); SET LOCAL ROLE authenticated;
 SELECT count(*) INTO n FROM public.messages WHERE id=m1 AND deleted_at IS NULL; ASSERT n=1,'Recipient must keep the message';
 SELECT count(*) INTO n FROM public.attachments WHERE message_id=m1; ASSERT n=1,'Recipient must keep the attachment';
 blocked:=false; BEGIN UPDATE public.messages SET sender_deleted_at=NULL WHERE id=m1; EXCEPTION WHEN raise_exception THEN blocked:=true; END;
 ASSERT blocked,'Recipient changes the sender copy';
 UPDATE public.messages SET deleted_at=now(), read_at=now() WHERE id=m2; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=1,'Recipient must trash its own copy';
 DELETE FROM public.messages WHERE id=m2;
 DELETE FROM public.messages WHERE id=m1;
 RESET ROLE;
 SELECT count(*) INTO n FROM public.messages WHERE id=m1; ASSERT n=0,'Row must go once both deleted it';
 SELECT count(*) INTO n FROM public.messages WHERE id=m2 AND recipient_purged_at IS NOT NULL AND sender_purged_at IS NULL; ASSERT n=1,'Sender must keep m2';

 -- Automatic emptying of the sender's trash leaves the recipient's copy.
 PERFORM set_config('request.jwt.claims','',true);
 UPDATE public.messages SET sender_deleted_at=now()-interval '400 days' WHERE id=m4;
 PERFORM public.purge_old_trash();
 SELECT count(*) INTO n FROM public.messages WHERE id=m4 AND sender_purged_at IS NOT NULL AND recipient_purged_at IS NULL; ASSERT n=1,'Automatic emptying must spare the recipient';
 RAISE EXCEPTION 'OWN_COPY_TEST_OK';
END $$;
