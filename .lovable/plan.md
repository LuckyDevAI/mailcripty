# Funzioni email più usate: risposta, ricerca, bozze, firma, allegati

Aggiunta delle quattro aree mancanti rispetto a un client email completo, mantenendo la cifratura end-to-end (il server continua a vedere solo dati cifrati).

## 1. Rispondi / Rispondi a tutti / Inoltra

- Pulsanti su ogni messaggio aperto.
- Il composer si precompila: destinatario, oggetto con `Re:` o `Fwd:` e il testo originale citato sotto una riga di separazione con mittente e data.
- "Rispondi a tutti" include anche gli altri destinatari del messaggio originale.
- I messaggi collegati vengono raggruppati in conversazione (thread) nella lista.

## 2. Ricerca locale completa

- Barra di ricerca in alto nella posta.
- Cerca su mittente, destinatario, oggetto, data e — decifrando in locale nel browser — anche nel testo dei messaggi cifrati.
- Per non rallentare, i testi decifrati vengono tenuti in una cache in memoria durante la sessione; nulla viene inviato al server e nulla in chiaro viene salvato su disco.
- Filtri rapidi: solo non letti, solo con allegati, solo preferiti.

## 3. Bozze automatiche

- Mentre si scrive, il messaggio viene salvato come bozza cifrata ogni pochi secondi.
- Nuova cartella "Bozze" con ripresa della scrittura al clic; la bozza sparisce dopo l'invio.
- Avviso se si chiude il composer con testo non inviato.

## 4. Firma e risposte automatiche

- Firma personale (testo) impostabile nella dashboard `/mailcripty`, aggiunta in fondo a ogni nuovo messaggio, disattivabile per singolo invio.
- Risposta automatica "fuori sede": testo, data inizio e fine; risponde una sola volta per mittente ogni 24 ore, gestita dall'attività pianificata già attiva.

## 5. Allegati cifrati

- Selezione file nel composer; ogni allegato viene cifrato nel browser con la stessa chiave AES del messaggio e caricato in uno spazio file privato.
- Download con decifratura locale; anteprima nome, tipo e dimensione.
- Le dimensioni degli allegati contano nella quota del piano (500 MB / 10 GB / 50 GB) e il limite blocca l'invio con messaggio chiaro.
- Limite per singolo messaggio: 25 MB complessivi.
- Verso destinatari esterni (non cifrati) gli allegati non vengono inviati: comparirà un avviso, perché l'email in chiaro non può trasportarli in sicurezza.

## Dettagli tecnici

- Nuove tabelle: `drafts` (bozze cifrate), `attachments` (metadati + percorso file), `user_settings` (firma, risposta automatica), più colonne `in_reply_to` e `thread_id` su `messages`; tutte con RLS per proprietario e GRANT espliciti.
- Bucket privato `attachments` con policy per cartella utente; conteggio byte incluso in `storage_used_bytes`.
- La risposta automatica riusa `mail-cron` esistente e una tabella di deduplica per mittente.
- Ricerca e decifratura interamente lato client, riutilizzando `src/lib/crypto.ts`.
