# Certificato gratuito e installer Windows firmato

## Situazione

Un certificato Authenticode "gratuito" a pagamento zero esiste solo in casi specifici. Le opzioni realistiche:

| Opzione | Costo | Elimina l'avviso? | Requisiti |
| --- | --- | --- | --- |
| SignPath Foundation (OSS) | Gratis | Sì (cert OV riconosciuto) | Il codice deve essere pubblico su GitHub con licenza open source e build riproducibile |
| Microsoft Store (pacchetto MSIX) | Gratis | Sì (firma Microsoft) | Pubblicazione dell'app nello Store; account sviluppatore ~19 USD una tantum |
| Azure Artifact Signing | A consumo (~10 USD/mese) | Sì | Verifica organizzazione con 3+ anni di storicità |
| Certificato self-signed | Gratis | No | L'avviso resta, utile solo per test interni |

MailCripty è un prodotto commerciale a sorgente chiuso: SignPath Foundation non è applicabile a meno di aprire il sorgente del client desktop.

## Percorso proposto

Fase 1 - Firma self-signed (subito, senza costi)
- Generare un certificato self-signed di sviluppo e integrarlo nella pipeline `release:win` già pronta.
- Il binario risulta firmato e verificabile per hash, ma Windows mostra ancora "editore sconosciuto": serve solo a validare la pipeline end-to-end.
- Pubblicare l'hash SHA-256 nella pagina download come verifica di integrità alternativa.

Fase 2 - Scelta della via gratuita definitiva (decisione tua)
- Via A: pacchetto MSIX pubblicato sul Microsoft Store. Firma gestita da Microsoft, zero avvisi, distribuzione anche via link diretto Store. Costo: solo l'account sviluppatore.
- Via B: aprire il sorgente del solo client desktop Electron e richiedere SignPath Foundation.
- Via C: certificato OV commerciale (200-500 EUR/anno) se si preferisce restare chiusi e fuori dallo Store.

Fase 3 - Rilascio firmato
- Caricamento dei build secret (`WINDOWS_CERT_P12_BASE64`, `WINDOWS_CERT_PASSWORD`, timestamp URL) oppure integrazione MSIX.
- Esecuzione di `bun run release:win`, pubblicazione dello zip firmato, aggiornamento versione, SHA-256 e firma Ed25519 nel manifest desktop.

## Dettagli tecnici

- `scripts/sign-windows.mjs` e `bun run release:win` sono già operativi: leggono i build secret e firmano senza altre modifiche.
- Per la via MSIX serve aggiungere un target `appx`/MSIX alla configurazione di packaging e un manifest con Identity Name assegnato dallo Store.
- L'installer NSIS `.exe` non è generabile in questa sandbox (Wine non funziona): la distribuzione resta zip + `Installa-MailCripty.bat`, oppure MSIX se si sceglie la via A.
- La pagina download e il manifest `desktop-version.ts` vanno aggiornati con nuova versione, hash e firma a ogni rilascio.

## Cosa serve da te

La scelta tra via A (Microsoft Store, gratis e senza avvisi), via B (open source + SignPath) o via C (certificato a pagamento). Nel frattempo posso completare la Fase 1.
