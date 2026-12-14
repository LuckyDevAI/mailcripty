-- Run with mailcripty.test_user_id set to an isolated test account.
-- The surrounding transaction MUST be rolled back; no data is retained.
DO $$
DECLARE
 u uuid := current_setting('mailcripty.test_user_id')::uuid;
 mid uuid := gen_random_uuid(); fid uuid := gen_random_uuid(); addr text;
 blocked boolean; n integer;
BEGIN
 SELECT email INTO STRICT addr FROM public.profiles WHERE id=u;
 INSERT INTO public.user_roles(user_id,role) VALUES(u,'admin') ON CONFLICT DO NOTHING;
 INSERT INTO public.messages(id,sender_id,recipient_id,sender_email,recipient_email,direction,is_encrypted,plain_body)
 VALUES(mid,u,u,addr,addr,'internal',false,'Isolated security check');
 INSERT INTO public.spam_feedback(id,user_id,message_id,sender_email,verdict) VALUES(fid,u,mid,addr,'spam');
 ASSERT public.claim_spam_feedback_learning(fid), 'First feedback claim should succeed';
 ASSERT NOT public.claim_spam_feedback_learning(fid), 'Repeated feedback claim must fail';
 PERFORM set_config('request.jwt.claims',json_build_object('sub',u,'role','authenticated','aal','aal2','email',addr)::text,true);
 SET LOCAL ROLE authenticated;
 blocked:=false;
 BEGIN UPDATE public.profiles SET mailcripty_address='unassigned-security-probe@mailcripty.com' WHERE id=u;
 EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 ASSERT blocked, 'Changing profile identity must fail';
 blocked:=false;
 BEGIN UPDATE public.profiles SET created_at='2020-01-01' WHERE id=u;
 EXCEPTION WHEN OTHERS THEN blocked:=true; END;
 ASSERT blocked, 'Changing profile creation date must fail';
 UPDATE public.profiles SET display_name=display_name WHERE id=u; GET DIAGNOSTICS n=ROW_COUNT;
 ASSERT n=1, 'Normal profile updates must remain allowed';
 blocked:=false;
 BEGIN UPDATE public.user_plans SET plan='top' WHERE user_id=u;
 EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
 ASSERT blocked, 'Paid self-plan update must fail through RLS';
 UPDATE public.messages SET is_spam=true WHERE id=mid; GET DIAGNOSTICS n=ROW_COUNT;
 ASSERT n=1, 'Recipient spam action must remain allowed';
 RESET ROLE;
END $$;
