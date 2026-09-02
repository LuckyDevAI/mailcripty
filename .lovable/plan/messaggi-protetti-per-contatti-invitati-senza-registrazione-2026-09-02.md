# Messaggi protetti per contatti invitati (senza registrazione)

## Come funziona davvero

Un destinatario senza account non ha una chiave pubblica, quindi non è possibile cifrare "per lui" nel senso classico. La soluzione è in due livelli, entrambi richiesti:

1. **Cassetta sicura via link** (nessun account)
   - Il messaggio viene cifrato con una chiave usa-e-getta generata sul dispositivo del mittente.
   - Il destinatario riceve nella sua email normale solo un avviso con un link: nessun contenuto in chiaro nell'email.
   - Aprendo il link inserisce un codice di accesso (OTP inviato separatamente / mostrato al mittente da comunicare a voce) e vede una **mini-dashboard MailCripty** con i messaggi ricevuti da quel mittente.
   - Può **rispondere in modo cifrato** dalla stessa pagina.
   - Scadenza accessi e messaggi: **10 giorni**.

2. **Attivazione dashboard ospite in un clic**
   - Nella mini-dashboard compare "Attiva la tua dashboard MailCripty gratuita".
   - Un clic crea l'account ospite: chiavi RSA generate nel browser, indirizzo `nome@mailcripty.com` proposto, accesso via magic link. Nessun modulo di registrazione.
   - Tutti i messaggi già ricevuti tramite link vengono ricifrati con la sua nuova chiave pubblica e migrati nella dashboard vera.

Da /home, il pulsante "Invita i tuoi contatti" genera l'invito; quando l'invitato apre il primo messaggio, entra automaticamente nel percorso sopra.

## Cosa vede l'utente

- **Mittente**: in fase di invio a un indirizzo esterno, opzione "Invia come messaggio protetto (link sicuro)" al posto dell'email in chiaro con banner rosso. Vede lo stato: inviato / aperto / scaduto.
- **Destinatario**: email di avviso neutra, pagina `/sicuro/<token>` con codice, lettura + risposta, invito ad attivare la dashboard.

## Dettagli tecnici

**Database (nuova migrazione, con GRANT + RLS)**
- `secure_threads`: id, sender_id, recipient_email, token_hash, otp_hash, expires_at (10 giorni), opened_at, guest_user_id (null finché non attiva), created_at.
- `secure_messages`: id, thread_id, direction (inbound/outbound), ciphertext, iv, wrapped_key (chiave AES avvolta con la chiave derivata dall'OTP), subject_ciphertext, created_at.
- Nessun accesso `anon` diretto: tutte le letture passano da server function con verifica token+OTP.
- Job giornaliero (aggancio al cron di manutenzione esistente) che cancella thread e messaggi oltre i 10 giorni.

**Crittografia**
- AES-256-GCM per il contenuto; chiave AES avvolta con una chiave derivata via PBKDF2/Argon2 dall'OTP + salt del thread. Il server conserva solo hash e ciphertext.
- Risposta dell'ospite: cifrata nel browser con la chiave pubblica RSA del mittente MailCripty (recuperata dal server), quindi leggibile solo dal mittente.

**Server functions / route**
- `src/lib/secure-share.functions.ts`: `createSecureThread`, `openSecureThread` (token+OTP, rate-limit), `replySecureThread`, `activateGuestAccount`.
- `src/routes/sicuro.$token.tsx`: route pubblica SSR-safe, nessun contenuto in chiaro nel loader; decifratura nel browser.
- Email di avviso: nuovo template `secure-notice` accanto agli altri in `src/lib/email-templates/`.

**Integrazione con l'esistente**
- `sendExternalMail` guadagna un flag `secure: true` che instrada al nuovo flusso invece dell'email in chiaro.
- Attivazione ospite: `signUp` con indirizzo `@mailcripty.com`, riuso di `HandleField` e della generazione chiavi già presente.
- Testi nuovi in `src/lib/i18n.tsx` / `i18n-home.ts` per tutte le lingue.

## Limite da dichiarare

Il link sicuro è protetto dal codice OTP: chi possiede sia il link sia il codice legge il messaggio. È lo stesso modello usato da Proton per i destinatari esterni. La sicurezza piena end-to-end arriva quando il contatto attiva la dashboard con le proprie chiavi.
