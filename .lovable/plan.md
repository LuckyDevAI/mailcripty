# Funzioni stile Gmail: cartelle, rubrica, calendario, invio differito

Quattro nuove funzioni dentro l'area riservata, coerenti con lo stile "Blu sicurezza" e con la cifratura end-to-end attuale.

## 1. Cartelle

- Cartelle di sistema: In arrivo, Inviati, Bozze, Speciali (stella), Cestino.
- Cartelle personali create dall'utente (nome + colore), rinominabili ed eliminabili.
- Ogni messaggio può essere spostato in una cartella, messo tra i preferiti o cestinato (il cestino svuota dopo 30 giorni).
- Barra laterale nella pagina Posta con conteggio dei non letti per cartella.

## 2. Rubrica

- Elenco contatti con nome, indirizzo (MailCripty o esterno), note e preferiti.
- Aggiunta rapida da un messaggio ricevuto ("Aggiungi ai contatti").
- Suggerimenti con completamento automatico nel campo destinatario del compositore.
- Indicatore se il contatto è cifrabile (utente MailCripty) o esterno (invio in chiaro).

## 3. Calendario

- Nuova pagina Calendario con vista mensile e agenda dei prossimi eventi.
- Eventi con titolo, descrizione, data/ora inizio e fine, giornata intera, luogo.
- Promemoria via email prima dell'evento (usa l'infrastruttura email già presente).
- Creazione evento da un messaggio ("Crea evento da questa email").
- Contenuti dell'evento cifrati lato client come i messaggi.

## 4. Invio differito

- Nel compositore: pulsante "Invia più tardi" con scelte rapide (tra 1 ora, domani mattina, lunedì) e data/ora personalizzata.
- I messaggi programmati restano in una cartella "Programmati", modificabili o annullabili fino all'invio.
- Un processo pianificato lato server consegna i messaggi all'ora prevista, sia cifrati sia esterni.

## Dettagli tecnici

Database (nuove tabelle con RLS per proprietario e GRANT):
- `mail_folders` (cartelle personali)
- colonne su `messages`: `folder_id`, `is_starred`, `deleted_at`, `scheduled_at`, `status` (bozza/programmato/inviato)
- `contacts` (rubrica)
- `calendar_events` + `event_reminders`

Consegna differita: endpoint `src/routes/api/public/send-scheduled.ts` protetto da segreto, invocato da pg_cron ogni minuto; per i messaggi cifrati il payload viene cifrato al momento della composizione e conservato già cifrato, così il server non vede mai il contenuto in chiaro.

Frontend: barra laterale cartelle in `mail.tsx`, nuove rotte `/rubrica` e `/calendario` sotto `_authenticated`, stringhe tradotte in tutte le lingue esistenti in `src/lib/i18n.tsx`.

## Ordine di lavoro

1. Migrazione database (cartelle, contatti, eventi, campi messaggi).
2. Cartelle + stella + cestino nella pagina Posta.
3. Rubrica con autocompletamento nel compositore.
4. Invio differito con cron di consegna.
5. Calendario con promemoria email.
