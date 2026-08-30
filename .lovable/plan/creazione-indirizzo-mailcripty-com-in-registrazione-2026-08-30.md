# Creazione indirizzo @mailcripty.com in registrazione

## Obiettivo

In fase di registrazione l'utente sceglie il proprio indirizzo `nome@mailcripty.com`, che diventa l'email di accesso a MailCripty (sostituisce l'email esterna).

## Cosa cambia nella schermata di registrazione

Sotto la frase "Crea la tua email @mailcripty.com, e usala per accedere a MailCripty.com" e sopra il campo "Tua email":

1. **Riga indirizzo**: un campo per il prefisso con suffisso fisso `@mailcripty.com` non modificabile.
   - Regole prefisso: 3-30 caratteri, solo minuscole `a-z`, cifre `0-9` e `. - _`; niente punto/trattino/underscore all'inizio o alla fine; unicità garantita.
   - Verifica disponibilità in tempo reale (con piccolo ritardo mentre si digita): esito verde "disponibile" o rosso "già in uso / non valido".
   - Il campo email esterno viene sostituito da questo indirizzo: si accede con `nome@mailcripty.com`.

2. **Campo Password** con:
   - Pulsante "Crea password automatica": genera una password casuale di 24 caratteri con lettere, cifre e simboli, la inserisce nel campo e la mostra con opzione "copia".
   - Oppure inserimento manuale: indicatore di robustezza che consiglia 20+ caratteri con cifre e simboli. L'avviso non blocca la registrazione.
   - Icona mostra/nascondi password, compatibile con i gestori di password già configurati.

3. Il pulsante di registrazione resta invariato; in caso di prefisso non disponibile viene disabilitato.

La schermata di accesso (login) resta invariata: si entra con l'indirizzo completo e la password.

## Dettagli tecnici

- **Database**: nuova colonna `mailcripty_address` (testo, unica, minuscola) su `public.profiles`, popolata dal trigger `handle_new_user` a partire dall'email dell'account. Indice unico case-insensitive.
- **Prefissi riservati**: tabella `public.reserved_handles` con voci come `admin`, `info`, `amministra`, `postmaster`, `abuse`, `support`, `noreply`; controllo incluso nella verifica di disponibilità.
- **Controllo disponibilità**: funzione SQL `SECURITY DEFINER` `public.is_handle_available(text)` che valida il formato e verifica che non sia già preso né riservato, esposta tramite RPC agli utenti anonimi (restituisce solo un booleano, nessun dato personale).
- **Registrazione**: `supabase.auth.signUp` con `email = prefisso@mailcripty.com`. Poiché non esiste una casella esterna a cui inviare la conferma, va attivata la conferma automatica dell'email nelle impostazioni di autenticazione.
- **Frontend**: modifica di `src/routes/index.tsx` (form di registrazione), nuovo componente per il campo handle e il generatore password, nuove chiavi di traduzione in `src/lib/i18n.tsx` per tutte le 11 lingue.
- Il salvataggio credenziali nel gestore di password (`offerCredentialSave`) continua a funzionare con il nuovo indirizzo.

## Nota importante

Con la conferma automatica non c'è più un'email esterna per il recupero password. Nel passo successivo conviene aggiungere in area account un'email di recupero facoltativa; se preferisci posso includerla già ora.
