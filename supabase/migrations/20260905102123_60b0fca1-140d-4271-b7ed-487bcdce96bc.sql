CREATE TABLE public.spam_tokens (
  token text PRIMARY KEY,
  spam_count integer NOT NULL DEFAULT 0,
  ham_count integer NOT NULL DEFAULT 0,
  weight real NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.spam_tokens TO service_role;

ALTER TABLE public.spam_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "spam_tokens service only"
  ON public.spam_tokens FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

CREATE INDEX spam_tokens_weight_idx ON public.spam_tokens (weight DESC);

CREATE OR REPLACE FUNCTION public.bump_spam_tokens(_tokens text[], _verdict text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  n integer;
BEGIN
  INSERT INTO public.spam_tokens (token, spam_count, ham_count)
  SELECT t,
         CASE WHEN _verdict = 'spam' THEN 1 ELSE 0 END,
         CASE WHEN _verdict = 'spam' THEN 0 ELSE 1 END
  FROM unnest(_tokens) AS t
  ON CONFLICT (token) DO UPDATE
    SET spam_count = public.spam_tokens.spam_count + EXCLUDED.spam_count,
        ham_count = public.spam_tokens.ham_count + EXCLUDED.ham_count,
        updated_at = now();

  UPDATE public.spam_tokens s
     SET weight = ((s.spam_count + 1.0) / (s.spam_count + s.ham_count + 2.0))::real
   WHERE s.token = ANY(_tokens);

  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

REVOKE ALL ON FUNCTION public.bump_spam_tokens(text[], text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_spam_tokens(text[], text) TO service_role;