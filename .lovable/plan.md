# Cartellone con testo vivo nella home

## Cosa cambia
- L'immagine attuale del cartellone viene sostituita da una versione **vuota** (stesso cartellone e lucchetto, senza scritte), ricavata dall'immagine esistente.
- Sopra il cartellone il testo viene scritto come testo reale, con la prospettiva e lo stile del tuo CSS:
  - "La tua Email non è un / cartellone pubblicitario." (bianco)
  - "Rendila illeggibile a chiunque / tranne a te." (azzurro)
- Il testo segue la lingua scelta (11 lingue, già tradotte), quindi il cartellone diventa multilingua e leggibile da Google e dalle AI.

## Dettagli tecnici
- `imagegen--edit_image` sull'asset `mailcripty-security-billboard` per rimuovere le scritte -> nuovo asset `cartellone-vuoto`.
- `src/routes/home.tsx`: contenitore `relative`, `<img>` di sfondo, blocco testo `absolute` (top 27%, left 12%, width 55%, font monospace bold 3.4vw, transform perspective/rotate, text-shadow); su mobile 4.2vw / 25% / 65%.
- Classi in `src/styles.css` con colori tramite token tema (bianco e azzurro #93c5fd come variabili), niente colori fissi nei componenti.
- Il primo paragrafo torna ad essere l'h1 visibile (rimosso l'h1 nascosto).
- Verifica visiva con Playwright su desktop e mobile.
