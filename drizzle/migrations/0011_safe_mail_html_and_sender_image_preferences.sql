ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS html_envelope jsonb;
COMMENT ON COLUMN public.messages.html_envelope IS 'Optional original incoming HTML encrypted with recipient public key. The external mail is still not end-to-end encrypted; never store plaintext HTML here.';
CREATE TABLE public.mail_image_senders (
 user_id uuid NOT NULL,
 sender_email text NOT NULL CHECK (length(sender_email) BETWEEN 3 AND 320 AND sender_email = lower(trim(sender_email)) AND sender_email ~ '^[^[:space:]<>@]+@[^[:space:]<>@]+$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, sender_email)
);
GRANT SELECT, INSERT, DELETE ON public.mail_image_senders TO authenticated;
GRANT ALL ON public.mail_image_senders TO service_role;
ALTER TABLE public.mail_image_senders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read image sender preferences" ON public.mail_image_senders FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners allow sender images" ON public.mail_image_senders FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners revoke sender images" ON public.mail_image_senders FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));