ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS snoozed_until timestamp with time zone;
CREATE INDEX IF NOT EXISTS messages_snoozed_until_idx ON public.messages (snoozed_until);