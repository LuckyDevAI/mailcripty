# Nodi MX proprietari (mx1 / mx2) — fase di prova

Obiettivo: ricevere la posta esterna su server europei propri, al posto di Cloudflare
Email Routing. Il software è in `infra/mx-gateway/`.

## Come funziona

1. Il nodo riceve la posta sulla porta 25 con STARTTLS (certificato Let's Encrypt).
2. Accetta solo i domini configurati (non è un relay) e un destinatario per transazione.
3. Verifica SPF, DKIM e DMARC; rifiuta solo quando il mittente pubblica `p=reject` e il
   controllo fallisce. I risultati vengono aggiunti in testa al messaggio.
4. Consegna il MIME completo via HTTPS a `/api/public/inbound-email` con
   `INBOUND_EMAIL_SECRET`: è l'app a cifrarlo con la chiave pubblica del destinatario.
5. Risponde `250` al mittente solo dopo la conferma dell'app. Destinatario inesistente:
   rifiuto definitivo. Ogni altro esito: errore temporaneo, il mittente riprova.

Il messaggio resta solo in memoria per il tempo della consegna: nessuna coda su disco,
nessun volume dati, nei log solo ora, IP, domini, dimensione ed esito.

Limite da dichiarare con onestà: sul nodo e nell'app la posta esterna transita in chiaro
per il tempo necessario a cifrarla. Non è posta end-to-end.

## Fase 1 — nodo di prova (non tocca la posta attuale)

La prova usa un sottodominio dedicato, `mxtest.mailcripty.com`: la posta scritta a
`nome@mxtest.mailcripty.com` viene consegnata alla casella `nome@mailcripty.com`.
I record MX di `mailcripty.com` restano quelli di oggi.

1. Crea un server Debian 12 o Ubuntu 24.04 presso un provider europeo (1 vCPU, 2 GB RAM
   bastano). Verifica che la porta 25 in ingresso non sia bloccata dal provider.
2. Nel pannello del provider imposta il reverse DNS (PTR) dell'IP su `mx1.mailcripty.com`.
3. Nel DNS di `mailcripty.com` aggiungi (senza proxy, solo DNS):

   | Tipo | Nome | Valore | Priorità |
   | --- | --- | --- | --- |
   | A | `mx1` | IP del server | |
   | MX | `mxtest` | `mx1.mailcripty.com` | 10 |

4. Copia la cartella `infra/mx-gateway` sul server, poi:

   ```bash
   cd mx-gateway
   cp .env.example .env
   nano .env          # inserisci INBOUND_EMAIL_SECRET
   sudo ./setup.sh
   ```

   Lo script installa Docker, apre le porte 22/25/80, ottiene il certificato, ne programma
   il rinnovo e avvia il gateway.

5. Verifica: da Gmail o Outlook scrivi a `tuonome@mxtest.mailcripty.com`. Il messaggio deve
   comparire in «In arrivo» della casella `tuonome@mailcripty.com`.

   ```bash
   docker compose logs -f gateway     # atteso: "event":"delivered","api":200,"smtp":250
   ```

   Controllo TLS dall'esterno:

   ```bash
   openssl s_client -starttls smtp -connect mx1.mailcripty.com:25 -servername mx1.mailcripty.com
   ```

Per abilitare `mailcripty.eu` prima del cambio MX, dalla cartella `mx-gateway` esegui:
`sudo bash abilita-eu.sh`.

## Fase 2 — secondo nodo

Ripeti la fase 1 su un secondo server in un altro datacenter con `MX_HOSTNAME=mx2.mailcripty.com`
e aggiungi `MX mxtest → mx2.mailcripty.com` priorità 20. Spegni mx1 e verifica che la posta
entri da mx2.

## Fase 3 — passaggio in produzione (da fare solo dopo le prove)

1. In `.env` di entrambi i nodi: `ACCEPT_DOMAINS=mailcripty.com,mailcripty.eu` (più gli
   eventuali domini aziendali) e `docker compose up -d`.
2. Sostituisci i record MX dei domini con `mx1` (10) e `mx2` (20) e disattiva Email Routing.
3. `MTA_STS_MX` elenca già `mx1.mailcripty.com` per mailcripty.com (aggiunto in anticipo, modalità
   testing): al passaggio togli i nodi Cloudflare e aggiorna `.eu`. Aggiorna insieme anche i
   record mostrati in `/azienda`, il controllo MX in `src/lib/org.functions.ts`, SPF,
   `docs/mail-interoperability.md` e i testi della pagina Trasparenza.
4. Tieni il Worker Cloudflare attivo finché i vecchi MX non sono scaduti nelle cache DNS.

## Punti ancora aperti

- I domini aziendali sono un elenco fisso in `ACCEPT_DOMAINS`: per aggiungerne uno serve
  aggiornare i nodi.
- Nessuna protezione dedicata contro invii massivi oltre al limite di connessioni
  (`MAX_CLIENTS`): valutare prima della fase 3.
- Le risposte automatiche del Worker (`AUTO_REPLY`) non sono replicate.
