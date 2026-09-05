# Filtro antispam lato server: renderlo davvero attivo e capace di imparare

## Cosa ho verificato

Il motore antispam sul server esiste già ed è collegato alla posta in arrivo: ogni email esterna viene valutata prima di essere salvata, con reputazione del mittente, regole, somiglianza con campagne già note e classificatore A.I.; le segnalazioni "Segnala spam" / "Non è spam" vengono registrate.

Il problema è che **la parte che impara non è mai partita**:

- L'attività notturna che rilegge le segnalazioni e aggiorna il filtro riceve ogni volta una risposta "non autorizzato": la chiave usata dalla pianificazione non corrisponde a quella attesa dal server. Stessa cosa per l'attività di consegna programmata, che fallisce ogni minuto.
- Di conseguenza: nessun punteggio di reputazione registrato, nessuna impronta di campagna spam salvata, l'ultimo aggiornamento del filtro non risulta mai eseguito.

## Cosa farò

1. **Sbloccare le attività pianificate** — allineare l'autenticazione dei due endpoint (aggiornamento antispam e consegna programmata) al meccanismo di chiavi gestito dalla piattaforma, con rotazione supportata, e ricreare le pianificazioni con la chiave corretta. Poi eseguirle a mano e mostrare che rispondono "ok".

2. **Apprendimento anche senza A.I.** — oggi la memoria delle campagne dipende dalle impronte semantiche, che costano crediti A.I. Aggiungo un secondo livello che impara da solo: pesi statistici delle parole (stile bayesiano) calcolati dalle email segnalate, aggiornati a ogni ciclo notturno. Funziona anche quando l'A.I. è in pausa e migliora a ogni segnalazione.

3. **Apprendimento immediato** — alla segnalazione, la reputazione del mittente e del dominio si aggiorna subito (non solo la notte), così un mittente segnalato smette di arrivare in arrivo già dal messaggio successivo.

4. **Promozione automatica delle regole ricorrenti** — schemi che compaiono in molte segnalazioni diverse diventano regole attive, visibili e cancellabili nel pannello Amministrazione.

5. **Pannello di controllo verificabile** — nella sezione manutenzione di /admin: ultimo aggiornamento eseguito, segnalazioni elaborate, mittenti in reputazione negativa, parole apprese, campagne memorizzate, e pulsante per eseguire subito il ciclo. Serve a dimostrare che il filtro lavora davvero.

6. **Prova sul campo** — inserisco due messaggi di prova (uno spam evidente, uno normale), eseguo il ciclo e verifico che il punteggio, la classificazione e la reputazione cambino come previsto.

## Dettagli tecnici

- `src/routes/api/public/spam-retrain.ts` e `mail-cron.ts`: sostituire il confronto manuale con `MAIL_CRON_SECRET` con `authenticateCronRequest` da `@/integrations/supabase/cron-auth`; ricreare i job `cron.job` con l'header basato sul segreto gestito dalla piattaforma.
- Migrazione: tabella `spam_tokens` (token, spam_count, ham_count, weight) con GRANT solo a `service_role`, RLS attiva; indice su `token`.
- `src/lib/spam-retrain.server.ts`: calcolo dei pesi bayesiani sui messaggi segnalati, promozione di pattern ricorrenti in `spam_rules` con `source = 'learned'`, mantenimento della pulizia esistente.
- `src/lib/spam.server.ts`: nuovo livello 2b (punteggio bayesiano) applicato prima delle chiamate A.I., così l'A.I. viene interrogata meno spesso.
- `src/lib/spam.functions.ts`: aggiornamento immediato di `spam_reputation` dentro `reportSpam` / `reportNotSpam`.
- `src/components/admin/DailyMaintenanceSection.tsx`: nuove metriche dal `getDailyMaintenanceStatus` esteso.
