# Nuove FAQ: contenuti, metadati, trasparenza

Oggi le domande frequenti esistono solo dentro l'assistente di chat: non c'è una sezione visibile sul sito. Aggiungo i tre punti richiesti in modo che siano leggibili da chiunque e anche dai motori/AI.

## Cosa vedrà l'utente

Nuova sezione "Domande frequenti" in fondo alla pagina di presentazione (`/home`), sopra l'invito finale, con tre voci:

1. **Contenuto dei messaggi** — cifratura end-to-end, chiavi solo in mano agli utenti, impossibile fornire i contenuti nemmeno su ordine legale.
2. **Metadati** — conserviamo solo mittente, destinatario, data/ora e indirizzo IP; su ordine legalmente valido possiamo fornire solo questi.
3. **Trasparenza** — nessun dato ulteriore, nessuna backdoor, nessun accesso privilegiato o decifratura lato server.

Testi tradotti in tutte e 10 le lingue del sito.

Gli stessi tre punti vengono aggiunti alla base di conoscenza dell'assistente di chat, così risponde in modo coerente a domande su richieste giudiziarie e privacy.

## Dettagli tecnici

- `src/lib/i18n-home.ts`: nuove chiavi `home.faq.title`, `home.faq.q1/a1`, `q2/a2`, `q3/a3` in tutte le lingue.
- `src/routes/home.tsx`: nuova `<section>` con `<h2>` e tre blocchi `panel` (domanda in `h3`, risposta in paragrafo), coerente con lo stile delle sezioni esistenti.
- `src/routes/home.tsx` `head()`: aggiunta di uno script JSON-LD `FAQPage` con le tre domande (visibilità nelle risposte AI/Google).
- `src/routes/api/support-chat.ts`: tre righe in coda alle "FAQ ufficiali" con lo stesso contenuto.

Nessuna modifica a logica, database o sicurezza.
