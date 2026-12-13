CREATE TABLE public.support_request_limits (caller_hash text PRIMARY KEY, window_start timestamptz NOT NULL DEFAULT now(), requests integer NOT NULL DEFAULT 0);
GRANT ALL ON public.support_request_limits TO service_role;
ALTER TABLE public.support_request_limits ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.consume_support_request(p_caller_hash text, p_limit integer) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n integer; BEGIN
IF p_limit < 1 OR p_limit > 30 OR length(p_caller_hash) <> 64 THEN RETURN false; END IF;
DELETE FROM public.support_request_limits WHERE window_start < now() - interval '2 hours';
INSERT INTO public.support_request_limits(caller_hash,requests) VALUES(p_caller_hash,1) ON CONFLICT(caller_hash) DO UPDATE SET requests=CASE WHEN support_request_limits.window_start < now()-interval '1 hour' THEN 1 ELSE support_request_limits.requests+1 END,window_start=CASE WHEN support_request_limits.window_start < now()-interval '1 hour' THEN now() ELSE support_request_limits.window_start END RETURNING requests INTO n;
RETURN n <= p_limit; END $$;
REVOKE ALL ON FUNCTION public.consume_support_request(text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consume_support_request(text,integer) TO service_role;
CREATE TABLE public.support_tickets (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,sender_name text NOT NULL,reply_contact text NOT NULL,category text NOT NULL,subject text NOT NULL,message text NOT NULL,lang text NOT NULL DEFAULT 'it',platform text NOT NULL DEFAULT 'web',status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','resolved','closed')),created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX support_tickets_user_idx ON public.support_tickets(user_id);
GRANT ALL ON public.support_tickets TO service_role;
GRANT SELECT ON public.support_tickets TO authenticated;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own support tickets" ON public.support_tickets FOR SELECT TO authenticated USING(auth.uid()=user_id);