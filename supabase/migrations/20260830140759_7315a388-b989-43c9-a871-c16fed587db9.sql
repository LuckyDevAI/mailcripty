ALTER TABLE public.messages
  ALTER COLUMN sender_id DROP NOT NULL,
  ALTER COLUMN recipient_id DROP NOT NULL,
  ALTER COLUMN iv DROP NOT NULL,
  ALTER COLUMN ciphertext DROP NOT NULL,
  ALTER COLUMN encrypted_aes_key DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS is_encrypted BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS direction TEXT NOT NULL DEFAULT 'internal',
  ADD COLUMN IF NOT EXISTS plain_subject TEXT,
  ADD COLUMN IF NOT EXISTS plain_body TEXT,
  ADD COLUMN IF NOT EXISTS external_address TEXT;

ALTER TABLE public.messages
  ADD CONSTRAINT messages_direction_check CHECK (direction IN ('internal','outbound','inbound'));

CREATE OR REPLACE FUNCTION public.storage_used_bytes(_user_id UUID)
RETURNS BIGINT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(
    COALESCE(octet_length(ciphertext),0) + COALESCE(octet_length(encrypted_aes_key),0) +
    COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0) +
    COALESCE(octet_length(plain_subject),0) + COALESCE(octet_length(plain_body),0)
  ),0)::bigint
  FROM public.messages
  WHERE sender_id = _user_id OR recipient_id = _user_id
$$;

CREATE OR REPLACE FUNCTION public.enforce_storage_quota()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  owner UUID := COALESCE(NEW.sender_id, NEW.recipient_id);
BEGIN
  IF owner IS NULL THEN
    RETURN NEW;
  END IF;
  IF public.storage_used_bytes(owner) > public.plan_quota_bytes(public.current_plan(owner)) THEN
    RAISE EXCEPTION 'Spazio esaurito: aggiorna il tuo piano per continuare a inviare o ricevere messaggi.';
  END IF;
  RETURN NEW;
END;
$$;