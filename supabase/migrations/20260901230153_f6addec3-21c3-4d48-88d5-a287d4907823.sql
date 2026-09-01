CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS spam_score INTEGER,
  ADD COLUMN IF NOT EXISTS spam_reason TEXT,
  ADD COLUMN IF NOT EXISTS is_spam BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS messages_is_spam_idx ON public.messages (recipient_id, is_spam);

ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS spam_filter_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS spam_severity TEXT NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS spam_blocklist TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS spam_safelist TEXT[] NOT NULL DEFAULT '{}';

-- Reputazione mittente/dominio
CREATE TABLE IF NOT EXISTS public.spam_reputation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('sender','domain')),
  value TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  spam_count INTEGER NOT NULL DEFAULT 0,
  ham_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (kind, value)
);
GRANT ALL ON public.spam_reputation TO service_role;
ALTER TABLE public.spam_reputation ENABLE ROW LEVEL SECURITY;

-- Regole (manuali o apprese)
CREATE TABLE IF NOT EXISTS public.spam_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern TEXT NOT NULL,
  is_regex BOOLEAN NOT NULL DEFAULT true,
  weight INTEGER NOT NULL DEFAULT 20,
  origin TEXT NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual','learned')),
  hits INTEGER NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (pattern)
);
GRANT SELECT ON public.spam_rules TO authenticated;
GRANT ALL ON public.spam_rules TO service_role;
ALTER TABLE public.spam_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gli amministratori vedono le regole antispam"
  ON public.spam_rules FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Gli amministratori gestiscono le regole antispam"
  ON public.spam_rules FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Segnalazioni degli utenti
CREATE TABLE IF NOT EXISTS public.spam_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message_id UUID REFERENCES public.messages(id) ON DELETE CASCADE,
  sender_email TEXT NOT NULL,
  verdict TEXT NOT NULL CHECK (verdict IN ('spam','ham')),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.spam_feedback TO authenticated;
GRANT ALL ON public.spam_feedback TO service_role;
ALTER TABLE public.spam_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ognuno vede le proprie segnalazioni"
  ON public.spam_feedback FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Ognuno crea le proprie segnalazioni"
  ON public.spam_feedback FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Impronte semantiche delle campagne spam
CREATE TABLE IF NOT EXISTS public.spam_signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sample TEXT NOT NULL,
  embedding vector(1536) NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.spam_signatures TO service_role;
ALTER TABLE public.spam_signatures ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS spam_signatures_embedding_idx
  ON public.spam_signatures USING hnsw (embedding vector_cosine_ops);

CREATE OR REPLACE FUNCTION public.match_spam_signatures(query_embedding vector(1536), match_count int DEFAULT 3)
RETURNS TABLE (id uuid, sample text, similarity float)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT s.id, s.sample, 1 - (s.embedding <=> query_embedding) AS similarity
  FROM public.spam_signatures s
  ORDER BY s.embedding <=> query_embedding
  LIMIT match_count
$$;
REVOKE EXECUTE ON FUNCTION public.match_spam_signatures(vector, int) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.match_spam_signatures(vector, int) TO service_role;

-- Stato del riaddestramento (lock singolo + pausa)
CREATE TABLE IF NOT EXISTS public.spam_job_state (
  id TEXT PRIMARY KEY DEFAULT 'retrain',
  lease_until TIMESTAMPTZ,
  paused_reason TEXT,
  paused_at TIMESTAMPTZ,
  last_run_at TIMESTAMPTZ,
  last_result JSONB
);
GRANT ALL ON public.spam_job_state TO service_role;
ALTER TABLE public.spam_job_state ENABLE ROW LEVEL SECURITY;
INSERT INTO public.spam_job_state (id) VALUES ('retrain') ON CONFLICT (id) DO NOTHING;

-- Regole iniziali
INSERT INTO public.spam_rules (pattern, is_regex, weight, origin) VALUES
  ('\b(viagra|cialis|casino|slot|bitcoin|crypto ?wallet|forex|vincita|hai vinto|clicca qui|gratis subito)\b', true, 35, 'manual'),
  ('https?://[^\s]+\.(ru|cn|tk|xyz|top|click|zip)\b', true, 30, 'manual'),
  ('\b(conto|account|carta|password|iban)\b[^\n]{0,60}\b(bloccat\w+|sospes\w+|verific\w+|scadut\w+)\b', true, 40, 'manual'),
  ('(.)\1{5,}', true, 15, 'manual'),
  ('\b(bonifico urgente|trasferimento fondi|eredità|milioni di (euro|dollari))\b', true, 35, 'manual'),
  ('https?://(bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly)/', true, 20, 'manual')
ON CONFLICT (pattern) DO NOTHING;