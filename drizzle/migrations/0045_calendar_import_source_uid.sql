ALTER TABLE public.calendar_events ADD COLUMN source_uid text;

CREATE UNIQUE INDEX calendar_events_user_source_uid_idx
  ON public.calendar_events (user_id, source_uid)
  WHERE source_uid IS NOT NULL;

COMMENT ON COLUMN public.calendar_events.source_uid IS 'Identificativo stabile opzionale per importazione/esportazione iCalendar e prevenzione dei duplicati.';