# Riquadro di lettura nella posta

Aggiungere l'impostazione "Riquadro di lettura" con tre modalità, come nell'immagine: **A destra**, **In basso**, **Espandi sempre**. La scelta resta salvata sull'account e viene applicata subito alla casella.

## Come funzionerà

- **A destra** (predefinita): a sinistra l'elenco compatto dei messaggi (mittente, oggetto, data, allegato, non letto), a destra il messaggio selezionato con tutte le azioni attuali (rispondi, inoltra, archivia, cestino, segna letta, allegati, banner "NON CIFRATA").
- **In basso**: stesso comportamento, ma l'elenco sta sopra e il messaggio aperto sotto.
- **Espandi sempre**: la vista attuale, con tutti i messaggi già aperti uno sotto l'altro.
- Su schermi stretti (telefono/finestra piccola) elenco e messaggio restano impilati: si tocca un messaggio, si apre, e un pulsante "Indietro" torna all'elenco.
- Alla selezione di un messaggio ricevuto non letto resta attiva la marcatura automatica come letto già presente.

## Dove si sceglie

Nuovo riquadro "Riquadro di lettura" nelle impostazioni della posta, con le tre miniature cliccabili come nello screenshot (bordo evidenziato sull'opzione attiva). Aggiunta anche una scorciatoia con la stessa scelta nella barra strumenti della casella.

## Dettagli tecnici

- Migrazione: nuova colonna `reading_pane text not null default 'right'` su `public.user_settings`, con `check (reading_pane in ('right','bottom','expanded'))`. Le policy e i GRANT esistenti della tabella restano invariati.
- `src/hooks/useMailSettings.ts`: aggiungere `reading_pane` al tipo `MailSettings`, al valore `EMPTY` e alla select; salvataggio tramite l'`upsert` esistente.
- `src/components/mail/MailSettingsSection.tsx`: nuovo blocco con tre pulsanti-miniatura (SVG/div in Tailwind, nessuna immagine importata), token semantici del tema, salvataggio immediato.
- `src/routes/_authenticated/mail.tsx`: introdurre `selectedId` e un componente interno `MessageCard` estratto dal markup attuale del `visible.map(...)`, riusato sia nella modalità "Espandi sempre" (elenco completo, comportamento odierno invariato) sia nel riquadro di lettura (solo il messaggio selezionato). Il contenitore passa da `lg:grid-cols-[380px_1fr]` a un layout condizionato dalla modalità; in "bottom" elenco e lettura sono impilati con altezze scrollabili indipendenti.
- Nessuna modifica alla cifratura, alle bozze, al filtro antispam o alle regole di consegna.
