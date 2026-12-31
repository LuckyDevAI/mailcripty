# Archivio delle 70 lingue

Dal 31 dicembre 2026 l'app offre solo le 20 lingue principali. Qui sono conservate le altre 50, fuori dall'app pubblicata.

- `src/lib/languages.ts` e `src/lib/i18n/*.ts`: catalogo ed elenchi completi com'erano con 70 lingue.
- `src/lib/i18n/<area>/`: testi di 48 lingue; `src/lib/i18n/support/`: avvisi dell'assistenza.
- `testi-integrati-bn.txt` e `testi-legali-bn.json`: bengalese, che era integrato nei file dell'app.
- `public/flags/`: bandiere.
- L'inglese americano (`en-US`) usava gli stessi testi dell'inglese.

Per ripristinare una lingua: riportare i suoi file nello stesso percorso sotto la radice del progetto, rimettere la riga nel catalogo e nell'elenco della sua area, poi aggiungere le chiavi nuove rispetto all'inglese.
