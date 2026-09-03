# Nuovo piano "Enterprise" (oltre 100 utenti)

Aggiunta di una quarta scheda nella pagina `/piani`, senza prezzo pubblico: l'azienda contatta MailCripty per un preventivo personalizzato e sconti a volume.

## Contenuto della scheda

- Titolo: **ENTERPRISE**
- Sottotitolo: "Per aziende e organizzazioni oltre 100 utenti"
- Al posto del prezzo: **"Su richiesta"** con sottotitolo "Sconti a volume da 100 utenti in su"
- Elenco vantaggi:
  - Tutto quello incluso in Top
  - Da 100 utenti in su, sconti a volume
  - Dominio aziendale personalizzato
  - Alias illimitati per utente
  - Gestione centralizzata degli account
  - Supporto dedicato con referente
- Pulsante: **"Richiedi informazioni"** (stile oro, coerente con Top) che apre l'email precompilata verso `info@mailcripty.com` con oggetto "Richiesta piano Enterprise" e un corpo con i campi da compilare (azienda, numero utenti, esigenze). In alternativa, un link secondario "Parla col supporto" che apre la chat di assistenza già presente.

## Layout

La griglia dei piani passa da 3 a 4 colonne su schermo largo (2 colonne su schermo medio, 1 su piccolo), mantenendo lo stesso stile delle schede attuali. Il badge "PROMO 1 ANNO" resta solo su Pro e Top; Enterprise non ha badge promo.

## Effetti sul resto dell'app

- Nessuna modifica al database: Enterprise non è un livello di abbonamento acquistabile online, quindi il tipo `plan_tier` (free/pro/top) e le quote restano invariati.
- Nessun prodotto di pagamento creato: la scheda non apre il checkout.
- Il pannello admin potrà, in futuro, assegnare manualmente un piano a un cliente Enterprise — non incluso in questo intervento.

## Dettagli tecnici

- `src/lib/plans.ts`: la lista dei piani mostrati in pagina viene estesa con una voce di sola presentazione (senza `priceId`, senza `quotaBytes` usato per le quote reali), tenuta separata dal tipo `PlanTier` usato dal database.
- `src/routes/piani.tsx`: rendering della quarta scheda, CTA `mailto:` e griglia a 4 colonne.
- `src/lib/i18n.tsx`: nuove stringhe tradotte in tutte le lingue già presenti.
