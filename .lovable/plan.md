# Sezione Gmail dentro la Posta

Ogni utente collega il proprio account Google e legge/scrive la sua posta Gmail dentro MailCripty, con un avviso chiaro che quella posta **non** è protetta end-to-end.

## Cosa devi configurare tu, passo per passo

Questa parte va fatta una volta sola, prima che chiunque possa collegarsi.

1. **Apro il pannello di configurazione Google** (il riquadro di approvazione che compare in chat). Se nello spazio di lavoro non c'è ancora un'applicazione Google, la crei da lì.
2. **Nella console Google Cloud** (console.cloud.google.com, sezione "Credenziali") crei una credenziale OAuth di tipo "Applicazione web".
3. **Indirizzo di ritorno autorizzato**: incolli esattamente
   `https://connector-gateway.lovable.dev/api/v1/app-users/oauth2/callback`
   e nient'altro (non l'indirizzo di MailCripty).
4. **Schermata di consenso**: nome dell'app "MailCripty", email di assistenza, logo, link a privacy e termini (le pagine esistono già sul sito).
5. **Permessi richiesti**: profilo, email, lettura Gmail, invio Gmail e gestione etichette (per segnare come letto e cestinare).
6. **Copi ID client e segreto** nel pannello di configurazione aperto al punto 1.
7. **Pubblicazione**: finché l'app Google resta "in test" possono collegarsi solo gli indirizzi che aggiungi tu come tester (max 100). Per aprirla a tutti serve la verifica di Google, che per i permessi Gmail richiede anche una valutazione di sicurezza: è la parte più lunga (settimane). Consiglio: partire in modalità test con i tuoi indirizzi, e avviare la verifica in parallelo.

Finché i punti 1-6 non sono completati, la sezione Gmail resta visibile ma con lo stato "collegamento non ancora disponibile".

## Cosa costruisco io

**Nuova scheda "Gmail"** nella barra delle schede della Posta, accanto a In arrivo, Inviati, ecc.

- Se l'account non è collegato: riquadro con spiegazione, l'avviso sulla non cifratura e il pulsante "Collega Gmail" (si apre la finestra di consenso Google).
- Se è collegato: indirizzo Google collegato, elenco dei messaggi (mittente, oggetto, data, non letti in grassetto), ricerca, apertura del messaggio, segna come letto, cestina, risposta e nuovo messaggio inviato dall'indirizzo Gmail.
- Pulsante "Scollega Gmail" nelle impostazioni della posta.

**Avviso sempre visibile** sopra l'elenco Gmail, in stile banner d'attenzione (come quello già usato per la posta esterna): la posta Gmail resta sui server di Google, è leggibile da Google e non è protetta end-to-end come i messaggi MailCripty. Lo stesso avviso appare nel compositore quando si scrive da Gmail e nella finestra di collegamento prima del consenso.

Le due caselle restano separate: i messaggi Gmail non entrano nella cassaforte cifrata e non vengono copiati nel database.

## Dettagli tecnici

- Collegamento tramite App User Connector `google_mail`: consenso in finestra popup, codice monouso scambiato lato server.
- Nuova tabella `app_user_connections` (utente, connettore, chiave cifrata) con accesso solo al ruolo di servizio; la chiave dell'utente viene cifrata con AES-256-GCM prima del salvataggio.
- Nuovi file: `src/integrations/lovable/appUserConnector.ts`, `src/server/connectionKeyCrypto.ts`, `src/server/appUserConnections.server.ts`, `src/lib/gmail.functions.ts` (elenco, lettura, invio, etichette, disconnessione — tutte con `requireSupabaseAuth`), rotta di ritorno `src/routes/oauth/google-mail/return.tsx`, componente `src/components/mail/GmailPanel.tsx`.
- Le chiamate a Google avvengono solo lato server; al browser tornano solo i campi mostrati a schermo.
- Letture in blocco con le richieste raggruppate di Gmail per non superare i limiti.
- Testi tradotti in tutte le lingue già presenti.

## Ordine di lavoro

1. Pannello di configurazione Google e credenziali (passi 1-6 sopra).
2. Tabella e cifratura della chiave di collegamento.
3. Collegamento e scollegamento dell'account.
4. Elenco e lettura dei messaggi con avviso.
5. Invio, risposta, segna come letto e cestina.

## Nota su Yahoo

Per Yahoo non esiste un collegamento equivalente: l'unica via è l'inoltro automatico dalle impostazioni Yahoo verso l'indirizzo MailCripty (si riceve, non si risponde dall'indirizzo Yahoo). Lo tengo fuori da questo lavoro; se vuoi, dopo aggiungo una guida dedicata.
