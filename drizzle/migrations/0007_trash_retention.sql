ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS trash_retention_days integer NOT NULL DEFAULT 30;
ALTER TABLE public.user_settings ADD CONSTRAINT user_settings_trash_retention_chk CHECK (trash_retention_days IN (30,90,180,365));

CREATE OR REPLACE FUNCTION public.purge_old_trash()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  WITH doomed AS (
    SELECT m.id FROM public.messages m
    LEFT JOIN public.user_settings s ON s.user_id = COALESCE(m.recipient_id, m.sender_id)
    WHERE m.deleted_at IS NOT NULL
      AND m.deleted_at < now() - make_interval(days => COALESCE(s.trash_retention_days, 30))
    LIMIT 5000
  ), da AS (
    DELETE FROM public.attachments a USING doomed d WHERE a.message_id = d.id
  )
  DELETE FROM public.messages m USING doomed d WHERE m.id = d.id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.purge_old_trash() FROM PUBLIC, anon, authenticated;

DO $$ BEGIN
  PERFORM cron.unschedule('purge-old-trash') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname='purge-old-trash');
  PERFORM cron.schedule('purge-old-trash', '17 3 * * *', 'SELECT public.purge_old_trash()');
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'cron not available: %', SQLERRM;
END $$;