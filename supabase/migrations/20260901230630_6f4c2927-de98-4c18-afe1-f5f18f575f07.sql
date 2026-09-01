SELECT cron.schedule(
  'mailcripty-spam-retrain',
  '20 3 * * *',
  $$
  SELECT net.http_post(
    url := 'https://mailcripty.lovable.app/api/public/spam-retrain',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'MAIL_CRON_SECRET' LIMIT 1)
    ),
    body := '{}'::jsonb
  );
  $$
);