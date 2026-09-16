# Piano: Domini aziendali (Enterprise) — fastiseasy.com

## Obiettivo
Permettere a un'organizzazione (es. fastiseasy.com) di usare MailCripty con il proprio dominio: ricezione posta sul dominio, account multipli, alias aziendali, pannello di gestione per l'amministratore.

## Fase 1 — Database (una migrazione)

Nuove tabelle in `public` (con GRANT + RLS + policy):

- `organizations`: id, name, owner_user_id, status, created_at/updated_at.
- `org_domains`: id, org_id, domain (unique, lowercase), status (`pending`, `active`, `suspended`), dns records previsti (jsonb: mx/spf/dkim/dmarc), verified_at, created_at.
- `org_members`: id, org_id, user_id, org_role (`org_admin`, `member`), address (es. luca@fastiseasy.com, unique), created_at. Unique (org_id, user_id) e unique(address).
- Estendere `user_aliases`: colonna nullable `org_domain_id` per permettere alias su domini aziendali (il trigger `validate_user_alias` va aggiornato: se l'alias finisce con un dominio in `org_domains` attivo, vale la regex handle ma non il suffisso @mailcripty.com).
- Funzione `public.has_org_role(_user_id, _org_id, _role)` SECURITY DEFINER (pattern come `has_role`).

RLS: org_admin gestisce la propria organizzazione/membri/domini; membri vedono solo se stessi; service_role full; niente grant anon.

## Fase 2 — Ricezione posta sul dominio

- `src/routes/api/public/inbound-email.ts`: se il destinatario non è trovato tra profili/alias @mailcripty.com, cercare in `org_members.address` e negli alias con dominio aziendale attivo; consegnare a quel `user_id`. Consegna rifiutata se dominio non `active`.
- `lookup_recipient()` (funzione DB): includere gli indirizzi `org_members` così anche la posta cifrata interna funziona tra colleghi del dominio.
- Worker Cloudflare: aggiungere regola Email Routing per il dominio → stesso endpoint inbound (il cliente punta gli MX a Cloudflare, instradamento al nostro endpoint).

## Fase 3 — Invio come @dominioaziendale

- In composizione (`mail.tsx` / external-mail functions): il mittente può scegliere tra i propri indirizzi (principale, alias, indirizzo aziendale attivo).
- Invio esterno: il servizio di invio deve firmare DKIM per il dominio cliente — fase che richiede configurazione per-dominio lato provider di invio; finché non configurato, invio solo interno al dominio + risposta come alias @mailcripty.com. (Nota: vero invio SMTP come dominio cliente richiede SPF/DKIM del provider su quel dominio.)

## Fase 4 — Pannello aziendale

- Nuova pagina autenticata `/org` (visibile solo agli org_admin): stato domini con record DNS da configurare, elenco membri (crea/sospendi, assegna indirizzo e alias), quota spazio aggregata.
- Creazione membri: invito via link (l'utente si registra con email @dominio e viene collegato all'org) — il trigger `handle_new_user` collega account registrati con dominio attivo a `org_members` pending.
- Admin globale `/admin` → MailManager: colonna organizzazione/dominio, moderazione invariata.

## Fase 5 — fastiseasy.com come primo cliente

- Seed organizzazione "Fastiseasy" con dominio fastiseasy.com, owner = admin.dev.ai@mailcripty.com.
- Guida DNS per il passaggio da Zoho: MX → Cloudflare Email Routing, SPF/DKIM/DMARC, finestra di migrazione (Zoho resta attivo finché gli MX non cambiano).

## Fuori scope (fasi successive)

- Fatturazione per organizzazione (Paddle per-org).
- Invio SMTP autenticato con firma DKIM per-dominio (richiede provider esterno configurato per ogni dominio).
- Migrazione storico email da Zoho (IMAP import).

## Verifica

- Migrazione applicata, typecheck, test con indirizzo finto su dominio attivo: consegna inbound 200, lookup_recipient trova l'utente, UI composizione mostra selettore mittente.
