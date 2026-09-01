CREATE TABLE public.account_deletion_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text,
  status text NOT NULL DEFAULT 'completed',
  reason text,
  ip text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.account_deletion_logs TO authenticated;
GRANT ALL ON public.account_deletion_logs TO service_role;

ALTER TABLE public.account_deletion_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view deletion logs"
ON public.account_deletion_logs FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX account_deletion_logs_created_at_idx ON public.account_deletion_logs (created_at DESC);