-- Run as a privileged role with mailcripty.test_peer_id (an existing recipient) set.
-- The final exception ALWAYS rolls everything back: "ACCOUNT_DELETION_TEST_OK" means success.
DO $$
DECLARE
 s uuid := gen_random_uuid(); r uuid := current_setting('mailcripty.test_peer_id')::uuid;
 sm text := 'deletion-probe-'||left(s::text,8)||'@example.com'; rm text; n integer;
 m1 uuid:=gen_random_uuid(); m2 uuid:=gen_random_uuid(); m3 uuid:=gen_random_uuid(); m4 uuid:=gen_random_uuid(); m5 uuid:=gen_random_uuid();
BEGIN
 SELECT email INTO STRICT rm FROM public.profiles WHERE id=r;
 INSERT INTO auth.users(id,email,aud,role) VALUES(s,sm,'authenticated','authenticated');
 INSERT INTO public.user_roles(user_id,role) VALUES(s,'admin'); -- mail access without a subscription
 INSERT INTO public.messages(id,sender_id,recipient_id,sender_email,recipient_email,direction,is_encrypted,ciphertext,sender_ciphertext,status,sender_purged_at,recipient_purged_at)
 VALUES(m1,s,r,sm,rm,'internal',true,'for recipient','for sender','sent',NULL,NULL),
  (m2,s,r,sm,rm,'internal',true,'x','y','sent',now(),NULL),
  (m3,s,r,sm,rm,'internal',true,'x','y','scheduled',NULL,NULL),
  (m4,s,r,sm,rm,'internal',true,'x','y','sent',NULL,now()),
  (m5,s,s,sm,sm,'internal',true,'x','y','sent',NULL,NULL);
 INSERT INTO public.attachments(message_id,owner_id,recipient_id,storage_path,filename,mime_type,size_bytes,iv,key_for_recipient,key_for_sender)
 VALUES(m1,s,r,s||'/probe','a.txt','text/plain',1,'x','recipient key','sender key');

 DELETE FROM auth.users WHERE id=s;

 SELECT count(*) INTO n FROM public.messages WHERE id=m1 AND sender_id IS NULL AND ciphertext='for recipient' AND sender_ciphertext IS NULL AND sender_email=sm;
 ASSERT n=1,'Delivered copy must stay without the sender copy';
 SELECT count(*) INTO n FROM public.messages WHERE id=m2; ASSERT n=1,'Copy already deleted by the sender must stay';
 SELECT count(*) INTO n FROM public.messages WHERE id IN (m3,m4,m5); ASSERT n=0,'Unsent, recipient-deleted and own mail must go';
 SELECT count(*) INTO n FROM public.attachments WHERE message_id=m1 AND owner_id=r AND key_for_sender='recipient key'; ASSERT n=1,'Attachment must pass to the recipient';

 PERFORM set_config('request.jwt.claims',json_build_object('sub',r,'role','authenticated','aal','aal2')::text,true); SET LOCAL ROLE authenticated;
 SELECT count(*) INTO n FROM public.messages WHERE id=m1; ASSERT n=1,'Recipient must read the message';
 SELECT count(*) INTO n FROM public.attachments WHERE message_id=m1; ASSERT n=1,'Recipient must read the attachment';
 UPDATE public.messages SET read_at=now(), deleted_at=now() WHERE id=m1; GET DIAGNOSTICS n=ROW_COUNT; ASSERT n=1,'Recipient must organise the message';
 DELETE FROM public.messages WHERE id=m1; RESET ROLE;
 SELECT count(*) INTO n FROM public.messages WHERE id=m1; ASSERT n=0,'Recipient deletion must be final';
 RAISE EXCEPTION 'ACCOUNT_DELETION_TEST_OK';
END $$;
