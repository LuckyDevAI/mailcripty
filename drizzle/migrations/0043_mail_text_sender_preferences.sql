CREATE TABLE public.mail_text_senders (
 user_id uuid NOT NULL,
 sender_email text NOT NULL CHECK (length(sender_email) BETWEEN 3 AND 320 AND sender_email = lower(trim(sender_email)) AND sender_email ~ '^[^[:space:]<>@]+@[^[:space:]<>@]+$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, sender_email)
);
COMMENT ON TABLE public.mail_text_senders IS 'Exact MIME From addresses whose mail the owner prefers to read as plain text; absence means HTML (default).';
GRANT SELECT, INSERT, DELETE ON public.mail_text_senders TO authenticated;
GRANT ALL ON public.mail_text_senders TO service_role;
ALTER TABLE public.mail_text_senders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read text sender preferences" ON public.mail_text_senders FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners prefer text for sender" ON public.mail_text_senders FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners restore html for sender" ON public.mail_text_senders FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));