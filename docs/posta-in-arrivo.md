# Ricezione posta esterna su @mailcripty.com

La posta in arrivo viene consegnata a MailCripty tramite Cloudflare Email Routing.

## Stato attuale

- Endpoint attivo: `https://mailcripty.com/api/public/inbound-email` (risponde 401 senza secret: corretto).
- Secret `INBOUND_EMAIL_SECRET` presente nel progetto.
- Nessun messaggio in entrata registrato finora: manca il collegamento su Cloudflare.

> Usare sempre il dominio **mailcripty.com**. L'endpoint su `mailcripty.lovable.app`
> risponde con un redirect 307 e Cloudflare non lo segue.

## Configurazione (una tantum)

1. Cloudflare -> dominio `mailcripty.com` -> **Email** -> **Email Routing**: abilitalo e
   lascia che Cloudflare crei i record MX e SPF.
2. **Workers & Pages** -> **Create Worker**: incolla il contenuto di
   `workers/cloudflare-inbound-email.js` e pubblica.
3. Nel Worker, **Settings -> Variables**: aggiungi `INBOUND_EMAIL_SECRET` (stesso valore
   del secret del progetto) come variabile cifrata. Facoltativo: `INBOUND_ENDPOINT`.
4. Email Routing -> **Routing rules** -> **Catch-all address** -> azione **Send to a Worker**
   e seleziona il Worker appena creato. Salva.

## Verifica

Invia una mail a `admin.dev.ai@mailcripty.com` da un indirizzo esterno: entro pochi secondi
compare in "In arrivo". In caso di errore, i log del Worker mostrano lo stato HTTP restituito
dall'endpoint (401 = secret errato, 404 = destinatario inesistente).

## Nota sugli indirizzi

Il dominio corretto è `mailcripty.com`. Le prove inviate a `mailcrpty.com` (senza la "i")
non arrivano mai: quel dominio non appartiene al servizio.
