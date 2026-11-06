# Prova gratuita di 30 giorni, poi Pro

## Cosa cambia per l'utente
- Il piano "Free 500 MB per 3 mesi" sparisce. Al suo posto: **"Inizia la tua prova gratuita di 30 giorni"**.
- All'iscrizione l'utente inserisce la carta (checkout Paddle). Nei 30 giorni ha 500 MB.
- Al **20° giorno** riceve un'email: "Il tuo piano Pro partirà tra 10 giorni, salvo disdetta", con link per disdire.
- Al **30° giorno**, se non ha disdetto, parte in automatico **Pro: 10 € il primo anno** (poi ogni 6 mesi, come oggi), con 10 GB.
- Se disdice durante la prova, nessun addebito e l'account si blocca alla fine dei 30 giorni.

## Dove aggiorno i testi
- Home, /piani, /professionisti, /studi-legali, blog (IT ed EN), domande frequenti, EULA/termini, chat di assistenza, impostazioni della cassetta.
- Tutte le 10 lingue.
- Client desktop (Windows, macOS, Linux) e app Android: usano il sito pubblicato, quindi prendono i nuovi testi in automatico; aggiorno anche i testi interni del pacchetto desktop se citano i 3 mesi.
- Memoria del progetto: sostituisco la regola "Free 3 mesi" con "prova 30 giorni, poi Pro".

## Dettagli tecnici
- Paddle: aggiungo un periodo di prova di 30 giorni al prezzo `mailcripty_pro_yearly` (stesso ID, prezzo invariato). Checkout aperto subito dopo la registrazione con `customData.userId`.
- Webhook: lo stato `trialing` vale come attivo con quota 500 MB; `active` sul prodotto Pro dà 10 GB.
- Accesso: senza abbonamento `trialing`/`active` l'account non entra nella cassetta (controllo lato server, non solo grafico).
- Email del 20° giorno: nuovo modello "trial-reminder" (IT/EN secondo la lingua utente), inviato da un'attività programmata giornaliera che cerca le prove con fine tra 10 giorni; chiave di unicità per non inviarla due volte.
- `src/lib/plans.ts` diventa la fonte unica di durata prova e spazio; i testi la leggono da lì.
- Test: regole "prova = 30 giorni", "promemoria al 20° giorno", "quota prova = 500 MB".

## Da sapere
- Gli store (Google Play) possono non accettare il pagamento Paddle dentro l'app Android: da verificare prima di pubblicare l'app.
