# Riattivare le attività pianificate (consegna programmata, promemoria, antispam)

## Cosa ho verificato
- Le due attività pianificate esistono e partono regolarmente (ogni minuto e ogni notte alle 03:20): l'errore "permission denied for schema cron" non le ha cancellate.
- Il vero problema: **tutte le 360 chiamate delle ultime 24 ore sono state rifiutate dal server con "non autorizzato"**. La chiave salvata nel database per le attività non coincide con quelle che il server accetta. Quindi email programmate, promemoria calendario, risposte automatiche, avvisi spazio e apprendimento antispam non vengono eseguiti.

## Cosa farò
1. Generare una nuova chiave segreta condivisa e salvarla sia tra i segreti del server sia nel database, così coincidono.
2. Far accettare ai due indirizzi del server il controllo di autenticazione standard della piattaforma (con supporto alla rotazione), mantenendo le vecchie chiavi come riserva.
3. Aggiornare le due attività pianificate perché usino la nuova chiave.
4. Controllare le chiamate successive: devono rispondere "ok" invece di "non autorizzato", e verificare che un messaggio programmato di prova venga consegnato.

## Dettagli tecnici
- `src/routes/api/public/mail-cron.ts` e `spam-retrain.ts`: prima `authenticateCronRequest` (LOVABLE_CRON_SECRET), poi fallback ai segreti esistenti.
- Vault: inserire `LOVABLE_CRON_SECRET` con lo stesso valore del segreto server (generato/ruotato), e `cron.alter_job` sui job `mailcripty-mail-cron` e `mailcripty-spam-retrain` per leggere quel nome.
- Verifica con `net._http_response` (status 200) e `cron.job_run_details`.
