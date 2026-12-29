ALTER TABLE public.calendar_events
  ADD COLUMN reminder_offsets_minutes integer[],
  ADD COLUMN reminder_sent_offsets_minutes integer[] NOT NULL DEFAULT '{}';

ALTER TABLE public.calendar_events
  ADD CONSTRAINT calendar_events_reminder_offsets_valid CHECK (
    reminder_offsets_minutes IS NULL OR (
      cardinality(reminder_offsets_minutes) BETWEEN 1 AND 10
      AND 0 <= ALL (reminder_offsets_minutes)
      AND 525600 >= ALL (reminder_offsets_minutes)
    )
  ),
  ADD CONSTRAINT calendar_events_reminder_sent_offsets_valid CHECK (
    0 <= ALL (reminder_sent_offsets_minutes)
    AND 525600 >= ALL (reminder_sent_offsets_minutes)
  );

CREATE INDEX calendar_events_reminder_due_idx
  ON public.calendar_events (starts_at)
  WHERE reminder_minutes IS NOT NULL OR reminder_offsets_minutes IS NOT NULL;

COMMENT ON COLUMN public.calendar_events.reminder_offsets_minutes IS 'Minuti di anticipo dei promemoria email multipli; NULL quando il nuovo evento non ha promemoria. Il singolo reminder_minutes resta per gli eventi esistenti.';
COMMENT ON COLUMN public.calendar_events.reminder_sent_offsets_minutes IS 'Minuti di anticipo già inviati per i promemoria multipli; ogni avviso viene segnato separatamente.';