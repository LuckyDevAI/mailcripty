CREATE TABLE public.secure_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_address text NOT NULL,
  recipient_email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  otp_hash text NOT NULL,
  salt text NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 days'),
  opened_at timestamptz,
  guest_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX secure_threads_sender_idx ON public.secure_threads(sender_id);
CREATE INDEX secure_threads_expires_idx ON public.secure_threads(expires_at);

CREATE TABLE public.secure_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.secure_threads(id) ON DELETE CASCADE,
  direction text NOT NULL CHECK (direction IN ('outbound','inbound')),
  iv text NOT NULL,
  ciphertext text NOT NULL,
  subject_ciphertext text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX secure_messages_thread_idx ON public.secure_messages(thread_id, created_at);

GRANT SELECT, DELETE ON public.secure_threads TO authenticated;
GRANT ALL ON public.secure_threads TO service_role;
GRANT SELECT ON public.secure_messages TO authenticated;
GRANT ALL ON public.secure_messages TO service_role;

ALTER TABLE public.secure_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secure_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Senders view their secure threads"
  ON public.secure_threads FOR SELECT TO authenticated
  USING (auth.uid() = sender_id);

CREATE POLICY "Senders delete their secure threads"
  ON public.secure_threads FOR DELETE TO authenticated
  USING (auth.uid() = sender_id);

CREATE POLICY "Senders view their secure messages"
  ON public.secure_messages FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.secure_threads t
    WHERE t.id = secure_messages.thread_id AND t.sender_id = auth.uid()
  ));

CREATE OR REPLACE FUNCTION public.delete_expired_secure_threads()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  removed integer;
BEGIN
  DELETE FROM public.secure_threads WHERE expires_at < now();
  GET DIAGNOSTICS removed = ROW_COUNT;
  RETURN removed;
END;
$$;