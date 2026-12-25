# Interoperabilità MailCripty: prima fase

## Cosa è predisposto

- WKD in formato diretto su entrambi i domini: `/.well-known/openpgpkey/hu/<hash>` e file `policy` vuoto.
- Formato avanzato implementato, ma non pubblicizzato: richiede collegare prima i sottodomini `openpgpkey` con HTTPS. Il formato diretto resta utilizzabile in loro assenza.
- GET restituisce esclusivamente certificati OpenPGP pubblici binari con identità email autofirmata valida e capacità di cifratura; HEAD verifica l'esistenza; OPTIONS consente letture cross-origin.
- Il digest WKD segue lo standard SHA-1/z-base32 del prefisso, senza rimuovere punti. Non è un digest usato per cifrare messaggi.
- Directory con lettura privata del proprietario dopo MFA, scritture del servizio soltanto, nessun elenco pubblico e ricerca anonima per singolo hash. Il lookup ricontrolla il proprietario effettivo anche dopo eliminazione/trasferimento di un alias.
- Policy MTA-STS dedicate a ciascun dominio su `/.well-known/mta-sts.txt`, modalità `testing`, validità 24 ore.

## Attivazione di MTA-STS

La policy va servita da `https://mta-sts.<dominio>/.well-known/mta-sts.txt` con certificato valido e senza login, redirect o challenge. Il solo file sul dominio principale non attiva lo standard.

| Dominio | MX verificati il 16 novembre 2026 | Gestore DNS |
| --- | --- | --- |
| mailcripty.com | route1.mx.cloudflare.net, route2.mx.cloudflare.net, route3.mx.cloudflare.net (la policy elenca in anticipo anche mx1.mailcripty.com, nodo proprietario non ancora nei record MX) | Cloudflare |
| mailcripty.eu | route1.mx.cloudflare.net, route2.mx.cloudflare.net, route3.mx.cloudflare.net (la policy elenca in anticipo anche mx1.mailcripty.com, nodo proprietario non ancora nei record MX) | Cloudflare |

I due sottodomini MTA-STS sono stati collegati tramite la procedura Lovable, con record di instradamento verificati e stato connesso. Il codice nuovo resta nell'anteprima finché non viene pubblicato. La zona europea è delegata a Cloudflare e usa la cifratura SSL/TLS «Completo»; il registrar resta IONOS.

Solo dopo pubblicazione e verifica HTTPS del file corretto si può aggiungere, per ciascuna zona:

```text
Tipo: TXT
Nome: _mta-sts
Valore: v=STSv1; id=2026122502
```

La modalità `testing` non impone ancora TLS e non blocca il trasporto insicuro. Prima di `enforce`, verificare STARTTLS e catena/nomi dei certificati di tutti gli MX, predisporre una destinazione TLS-RPT monitorata e verificare i rapporti. Incrementare l'ID a ogni variazione del file.

Il record `_mta-sts` non è stato aggiunto anticipatamente: attende la pubblicazione e la verifica del contenuto HTTPS corretto su entrambi i sottodomini. Entrambi i record vanno gestiti nelle rispettive zone Cloudflare. Le verifiche sul sito pubblicato devono anche escludere redirect, schermate di login e challenge automatiche; i test locali non attestano il comportamento dell'hosting pubblico.

## Cosa non è ancora interoperabile

La cassetta usa ancora il formato WebCrypto esistente, non PGP/MIME. **Nessuna chiave degli account viene convertita o pubblicata automaticamente**: pubblicizzarla prima di poter decifrare PGP/MIME farebbe ricevere posta illeggibile.

La libreria OpenPGP.js 6.3.2 serve in questa fase per validare i certificati restituiti. La fase successiva deve includere generazione/importazione client, custodia cifrata della chiave privata con Master Password, esportazione/ripristino e revoca, associazione autofirmata di tutte le identità gemelle e alias, ricezione PGP/MIME con allegati, invio PGP/MIME, ricerca esterna delle chiavi e verifica del fingerprint. Solo allora aggiungere pubblicazione account e Autocrypt. Mai generare chiavi private sul server.

DNSSEC non equivale a DANE: i TLSA SMTP dipendono dai server MX del fornitore, non dal sito web. Non inventare TLSA per server di terzi e non dichiarare DANE attivo senza verifica della catena DNSSEC e dei certificati SMTP.

WKD, OpenPGP e MTA-STS non certificano conformità GDPR, residenza dei dati europea, eIDAS o REM/PEC. Il dominio `.eu` non è una certificazione.