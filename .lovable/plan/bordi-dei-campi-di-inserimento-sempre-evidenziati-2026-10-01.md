# Bordi dei campi di inserimento sempre evidenziati

## Richiesta
Tutti i campi di inserimento (Input, Textarea e i riquadri personalizzati che li contengono) devono avere **sempre** il bordo evidenziato e contrastato come nello screenshot (il bordo azzurro che oggi si vede solo quando il campo è selezionato), perché l'utente deve capire al colpo d'occhio dove cliccare per inserire il testo.

## Cosa cambia
- Il colore del bordo passa da `--input` (quasi invisibile sullo sfondo) a `--ring`, lo stesso colore dell'evidenziazione attuale, così resta coerente con ogni tema (blu nel tema Default, oro, rosa, ecc. negli altri temi).
- Spessore portato a 2 px per la visibilità dello screenshot.

## File da modificare
1. `src/components/ui/input.tsx` — base class: `border border-input` → `border-2 border-ring` (il ring a fuoco resta invariato).
2. `src/components/ui/textarea.tsx` — stessa modifica.
3. Riquadri personalizzati con bordo proprio attorno agli input (hanno `border border-border`):
   - `src/components/auth/HandleField.tsx` (riga ~118)
   - `src/routes/_authenticated/rubrica.tsx` (riga ~227)
   - `src/routes/_authenticated/dashboard.tsx` (riga ~431)
   - `src/routes/_authenticated/mailcripty.tsx` (input con `border border-input`, riga ~1638)
   Tutti passano a `border-2 border-ring`.

## Verifica
- Build OK.
- Controllo Playwright: campo Master Password nella home e una sezione della /dashboard con input → bordo evidenziato visibile anche senza selezione, in tema Default e in un tema alternativo (es. Orange Moon) per confermare che segue il colore del tema.
