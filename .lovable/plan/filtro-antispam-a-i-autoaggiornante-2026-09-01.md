# Filtro antispam A.I. autoaggiornante

Obiettivo: bloccare la posta indesiderata in arrivo senza rompere la cifratura end-to-end, con un modello che impara dalle segnalazioni degli utenti e migliora da solo nel tempo.

## Cosa vede l'utente

- Nuova cartella **Spam** nella barra delle schede di `/mail`, con contatore.
- Ogni messaggio in arrivo esterno viene valutato al momento della consegna: se il punteggio è alto finisce direttamente in Spam, se è medio resta in arrivo con un badge arancione "Sospetto" e il motivo in una riga breve (es. "mittente sconosciuto, link di pagamento").
- Nel menu `⋯` di ogni messaggio: **Segnala spam** e **Non è spam**. Ogni clic sposta il messaggio e insegna al filtro.
- I contatti in rubrica e gli alias personali sono sempre in lista sicura: non finiscono mai in Spam.
- Pulizia automatica: lo spam più vecchio di 30 giorni viene eliminato.
- In `/mailcripty` (impostazioni posta): interruttore filtro attivo/non attivo, livello di severità (permissivo / normale / severo), lista mittenti bloccati e lista sicura, modificabili a mano.

## Come funziona l'intelligenza

Tre livelli, dal più economico al più costoso, applicati in ordine:

1. **Reputazione** — tabella di punteggio per mittente e dominio, aggiornata a ogni segnalazione dell'utente. Un dominio già segnalato più volte viene bloccato subito, senza chiamare l'AI.
2. **Regole apprese** — parole chiave e schemi (link accorciati, allegati eseguibili, mittente che non corrisponde al dominio del reply-to) con pesi che si aggiornano automaticamente.
3. **Somiglianza semantica (embeddings)** — di ogni spam confermato viene salvata un'impronta numerica del testo. Un nuovo messaggio riscritto ma con lo stesso contenuto viene riconosciuto per somiglianza, senza bisogno di interrogare l'LLM. È il livello che rende il filtro davvero "autoaggiornante": ogni segnalazione allarga subito la memoria delle campagne note.
4. **Classificatore LLM** — solo per i messaggi che i livelli precedenti non risolvono: il testo in chiaro del messaggio esterno viene inviato al modello di Lovable AI, che restituisce punteggio 0-100, categoria (phishing, pubblicità, truffa, legittimo) e una motivazione breve.

**Autoaggiornamento**: un'attività pianificata giornaliera rilegge le segnalazioni delle ultime 24 ore, ricalcola i punteggi di reputazione, calcola le impronte dei nuovi spam confermati, promuove a regola automatica gli schemi ricorrenti, ritara le soglie ed elimina le impronte vecchie o smentite. Le regole così apprese sono visibili e cancellabili dal pannello `/admin`.


## Limite dovuto alla cifratura

I messaggi tra account MailCripty sono end-to-end: il server non può leggerli, quindi non vengono analizzati dall'AI lato server. Per questi si applica solo il livello di reputazione del mittente (e la segnalazione dell'utente) — corretto, perché lo spam reale arriva da fuori.

## Nota sul componente di esempio

Le espressioni di riconoscimento del componente demo (parole tipiche dello spam, domini sospetti .ru/.cn/.tk/.xyz, caratteri ripetuti, stringhe casuali) vengono riprese come regole iniziali del livello 2. Non viene invece usato il suo impianto: la memoria dello spam sta nel database, non nel `localStorage` del singolo browser (altrimenti si perde a ogni pulizia e non protegge gli altri utenti), l'analisi avviene alla consegna sul server e non al momento della scrittura, e la grafica segue i token di stile del progetto invece degli stili inline.

## Dettagli tecnici

- Nuove tabelle: `spam_reputation` (mittente/dominio, punteggio, conteggi), `spam_rules` (schema, peso, origine manuale/appresa), `spam_feedback` (messaggio, utente, verdetto, timestamp), `spam_signatures` (testo normalizzato + colonna `vector` con l'impronta), colonne `spam_score`, `spam_reason`, `is_spam` su `messages`. RLS per proprietario + GRANT espliciti; reputazione, regole e impronte sono lette solo dal service role.
- Estensione `pgvector` abilitata; `spam_signatures.embedding vector(1536)` con indice HNSW e funzione `match_spam_signatures(query_embedding, threshold)`; corrispondenza sopra ~0.90 di similarità coseno = spam certo, tra 0.80 e 0.90 = sospetto.
- Classificazione all'ingresso in `src/routes/api/public/inbound-email.ts`, subito prima dell'insert.
- Chiamate via Lovable AI Gateway: `openai/text-embedding-3-small` per le impronte (economico, alto volume) e un modello Gemini Flash con risposta JSON strutturata per la classificazione; gestione degli stati 402/403/429 con degradazione ai soli livelli di reputazione e regole — la consegna della posta non viene mai bloccata.
- Riaddestramento: nuovo endpoint `src/routes/api/public/spam-retrain.ts` chiamato una volta al giorno dall'attività pianificata già esistente, con lotto limitato, lock a riga singola, deduplica delle impronte e stato di pausa persistito.

- Funzioni server `reportSpam` / `reportNotSpam` in `src/lib/spam.functions.ts` con autenticazione.
- UI: scheda Spam e voci di menu in `src/routes/_authenticated/mail.tsx` e `MessageActionsMenu.tsx`; impostazioni in `MailSettingsSection.tsx`.
