-- 1. Conversazioni
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS in_reply_to uuid,
  ADD COLUMN IF NOT EXISTS thread_id uuid,
  ADD COLUMN IF NOT EXISTS has_attachments boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS messages_thread_idx ON public.messages(thread_id);

-- 2. Bozze cifrate
CREATE TABLE IF NOT EXISTS public.drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  iv text,
  ciphertext text,
  encrypted_aes_key text,
  scheduled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.drafts TO authenticated;
GRANT ALL ON public.drafts TO service_role;
ALTER TABLE public.drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own drafts" ON public.drafts;
CREATE POLICY "Users manage own drafts" ON public.drafts
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS drafts_updated_at ON public.drafts;
CREATE TRIGGER drafts_updated_at BEFORE UPDATE ON public.drafts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Allegati cifrati
CREATE TABLE IF NOT EXISTS public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES public.messages(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  storage_path text NOT NULL,
  filename text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/octet-stream',
  size_bytes bigint NOT NULL DEFAULT 0,
  iv text NOT NULL,
  key_for_recipient text,
  key_for_sender text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS attachments_message_idx ON public.attachments(message_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.attachments TO authenticated;
GRANT ALL ON public.attachments TO service_role;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants read attachments" ON public.attachments;
CREATE POLICY "Participants read attachments" ON public.attachments
  FOR SELECT TO authenticated
  USING (auth.uid() = owner_id OR auth.uid() = recipient_id);

DROP POLICY IF EXISTS "Owner writes attachments" ON public.attachments;
CREATE POLICY "Owner writes attachments" ON public.attachments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owner updates attachments" ON public.attachments;
CREATE POLICY "Owner updates attachments" ON public.attachments
  FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Participants delete attachments" ON public.attachments;
CREATE POLICY "Participants delete attachments" ON public.attachments
  FOR DELETE TO authenticated USING (auth.uid() = owner_id OR auth.uid() = recipient_id);

-- 4. Impostazioni utente: firma e risposta automatica
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  signature text NOT NULL DEFAULT '',
  signature_enabled boolean NOT NULL DEFAULT false,
  autoreply_enabled boolean NOT NULL DEFAULT false,
  autoreply_subject text NOT NULL DEFAULT 'Risposta automatica',
  autoreply_body text NOT NULL DEFAULT '',
  autoreply_from timestamptz,
  autoreply_to timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_settings TO authenticated;
GRANT ALL ON public.user_settings TO service_role;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own settings" ON public.user_settings;
CREATE POLICY "Users manage own settings" ON public.user_settings
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS user_settings_updated_at ON public.user_settings;
CREATE TRIGGER user_settings_updated_at BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Deduplica risposte automatiche
CREATE TABLE IF NOT EXISTS public.autoreply_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_email text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS autoreply_log_lookup ON public.autoreply_log(user_id, sender_email, sent_at DESC);
GRANT SELECT ON public.autoreply_log TO authenticated;
GRANT ALL ON public.autoreply_log TO service_role;
ALTER TABLE public.autoreply_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own autoreply log" ON public.autoreply_log;
CREATE POLICY "Users read own autoreply log" ON public.autoreply_log
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 6. Quota: gli allegati contano nello spazio del piano
CREATE OR REPLACE FUNCTION public.storage_used_bytes(_user_id uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (
    COALESCE((
      SELECT SUM(
        COALESCE(octet_length(ciphertext),0) + COALESCE(octet_length(encrypted_aes_key),0) +
        COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0) +
        COALESCE(octet_length(plain_subject),0) + COALESCE(octet_length(plain_body),0)
      ) FROM public.messages WHERE sender_id = _user_id OR recipient_id = _user_id
    ),0)
    + COALESCE((
      SELECT SUM(size_bytes) FROM public.attachments
      WHERE owner_id = _user_id OR recipient_id = _user_id
    ),0)
  )::bigint
$function$;