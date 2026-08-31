CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.schedule(
  'mailcripty-mail-cron',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://mailcripty.lovable.app/api/public/mail-cron',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer 4f4325acf27e10ef64e1d9f1407235c45fde80e8e8ec4235685a6677730d3982'
    ),
    body := '{}'::jsonb
  );
  $$
);