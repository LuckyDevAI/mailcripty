# Alias in oro sotto ogni account in MailManager

## Obiettivo
Nella tabella MailManager del pannello /admin, sotto l'indirizzo principale di ogni account, mostrare anche gli alias associati, evidenziati in colore oro.

## Cosa cambia per te
- Ogni riga dell'elenco mostra l'email principale e, sotto, i suoi eventuali alias (per esempio `info@mailcripty.com`) scritti in oro e leggermente più piccoli.
- La ricerca "Cerca per email…" trova un account anche digitando uno dei suoi alias.
- Le tre spunte (sospensione, congelamento, consegna metadati) restano per account: valgono anche per i suoi alias, come oggi.

## Dettagli tecnici
- `src/lib/mailmanager.functions.ts`: nuova funzione server admin `listAccountAliases` che legge `public.user_aliases` (client admin, stesso controllo `assertAdmin`) e restituisce `{ user_id, address }`.
- `src/components/admin/MailManagerSection.tsx`: carica gli alias insieme agli stati di moderazione, li raggruppa per `user_id`, li mostra nella cella Account sotto l'email principale con la classe token `text-gold`, e include gli alias nel filtro di ricerca.
- Nessuna modifica al database, alle policy o alla logica di moderazione.
