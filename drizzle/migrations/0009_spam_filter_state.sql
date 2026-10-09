CREATE TABLE public.spam_filter_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  model jsonb NOT NULL DEFAULT '{}'::jsonb,
  stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.spam_filter_state TO authenticated;
GRANT ALL ON public.spam_filter_state TO service_role;
ALTER TABLE public.spam_filter_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own spam filter select" ON public.spam_filter_state FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own spam filter insert" ON public.spam_filter_state FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own spam filter update" ON public.spam_filter_state FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own spam filter delete" ON public.spam_filter_state FOR DELETE TO authenticated USING (auth.uid() = user_id);