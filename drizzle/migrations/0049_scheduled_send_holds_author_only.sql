CREATE TABLE public.scheduled_send_holds (
  message_id uuid PRIMARY KEY REFERENCES public.messages(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('account_suspended', 'recipient_unavailable', 'external_paused', 'sender_not_owned')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX scheduled_send_holds_author_idx ON public.scheduled_send_holds (author_id);

GRANT SELECT ON public.scheduled_send_holds TO authenticated;
GRANT ALL ON public.scheduled_send_holds TO service_role;

ALTER TABLE public.scheduled_send_holds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authors read their own send holds"
  ON public.scheduled_send_holds FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = author_id);

COMMENT ON TABLE public.scheduled_send_holds IS 'Why a scheduled message has not been sent (or was blocked). Written only by the scheduled-mail job; readable only by the message author, never by the recipient.';
COMMENT ON COLUMN public.messages.send_hold_reason IS 'DEPRECATED: replaced by public.scheduled_send_holds, which only the author can read.';