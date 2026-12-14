ALTER TABLE public.account_moderation
  ADD COLUMN external_send_paused boolean NOT NULL DEFAULT false,
  ADD COLUMN external_send_paused_at timestamptz,
  ADD COLUMN external_send_resumed_at timestamptz;

CREATE TABLE public.external_send_log (
  provider_message_id text PRIMARY KEY,
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('message', 'autoreply', 'secure_notice')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX external_send_log_user_idx ON public.external_send_log (user_id, created_at);
CREATE INDEX external_send_log_created_idx ON public.external_send_log (created_at);
GRANT SELECT ON public.external_send_log TO authenticated;
GRANT ALL ON public.external_send_log TO service_role;
ALTER TABLE public.external_send_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read external send log" ON public.external_send_log
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.external_delivery_reports (
  event_id text PRIMARY KEY,
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('bounce', 'complaint')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX external_delivery_reports_user_idx ON public.external_delivery_reports (user_id, kind, created_at);
GRANT SELECT ON public.external_delivery_reports TO authenticated;
GRANT ALL ON public.external_delivery_reports TO service_role;
ALTER TABLE public.external_delivery_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read external delivery reports" ON public.external_delivery_reports
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));