CREATE POLICY no_self_paid_plan_insert ON public.user_plans AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (user_id IS DISTINCT FROM (SELECT auth.uid()) OR plan='free');
CREATE POLICY no_self_paid_plan_update ON public.user_plans AS RESTRICTIVE FOR UPDATE TO authenticated USING (true) WITH CHECK (user_id IS DISTINCT FROM (SELECT auth.uid()) OR plan='free');
ALTER TABLE public.spam_feedback ADD COLUMN learning_started_at timestamptz;
UPDATE public.spam_feedback SET learning_started_at=processed_at WHERE processed_at IS NOT NULL;
CREATE OR REPLACE FUNCTION public.claim_spam_feedback_learning(_feedback_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE claimed uuid;
BEGIN
 UPDATE public.spam_feedback f SET learning_started_at=now() WHERE f.id=_feedback_id AND f.learning_started_at IS NULL AND f.message_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.messages m WHERE m.id=f.message_id AND m.recipient_id=f.user_id AND lower(m.sender_email)=lower(f.sender_email)) RETURNING f.id INTO claimed;
 RETURN claimed IS NOT NULL;
END;
$function$;
REVOKE ALL ON FUNCTION public.claim_spam_feedback_learning(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_spam_feedback_learning(uuid) TO service_role;