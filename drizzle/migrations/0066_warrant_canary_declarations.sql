CREATE TABLE public.warrant_canary_declarations (
  version integer PRIMARY KEY CHECK (version > 1),
  issued_on date NOT NULL UNIQUE,
  expires_on date NOT NULL,
  statements jsonb NOT NULL CHECK (jsonb_typeof(statements) = 'array' AND jsonb_array_length(statements) = 4),
  payload text NOT NULL,
  signature text NOT NULL CHECK (signature ~ '^[A-Za-z0-9+/]{86}==$'),
  published_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_on = issued_on + 30)
);
CREATE INDEX warrant_canary_published_by_idx ON public.warrant_canary_declarations (published_by);
CREATE TABLE public.warrant_canary_reminders (
  version integer NOT NULL,
  kind text NOT NULL CHECK (kind IN ('week', 'due')),
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (version, kind)
);
REVOKE ALL ON public.warrant_canary_declarations, public.warrant_canary_reminders FROM PUBLIC, anon, authenticated, service_role;
-- Solo aggiunta: una dichiarazione pubblicata non si modifica e non si cancella.
GRANT SELECT, INSERT ON public.warrant_canary_declarations, public.warrant_canary_reminders TO service_role;
ALTER TABLE public.warrant_canary_declarations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warrant_canary_reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service reads canary" ON public.warrant_canary_declarations FOR SELECT TO service_role USING (true);
CREATE POLICY "Service adds canary" ON public.warrant_canary_declarations FOR INSERT TO service_role WITH CHECK (true);
CREATE POLICY "Service reads canary reminders" ON public.warrant_canary_reminders FOR SELECT TO service_role USING (true);
CREATE POLICY "Service adds canary reminders" ON public.warrant_canary_reminders FOR INSERT TO service_role WITH CHECK (true);