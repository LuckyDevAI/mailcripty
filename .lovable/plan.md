# Pubblicare MailCripty sul Microsoft Store (MSIX firmato da Microsoft)

Obiettivo: eliminare per sempre l'avviso "editore sconosciuto". Nello Store la firma la applica Microsoft: nessun certificato Authenticode da comprare.

La pipeline è già pronta nel progetto (`scripts/release-msix.mjs`, `scripts/make-store-assets.mjs`, workflow `MSIX (Microsoft Store)`). Restano solo i passi lato Partner Center, che devi fare tu.

## Passo 1 — Account sviluppatore

1. Vai su partner.microsoft.com/dashboard e registrati come sviluppatore Windows.
2. Costo una tantum: circa 19 USD (persona fisica) o 99 USD (società). Nessun rinnovo annuale.
3. Verifica dell'identità: per una società servono documenti aziendali e può richiedere alcuni giorni.

## Passo 2 — Riserva il nome dell'app

1. Dashboard → Crea nuovo prodotto → App MSIX/PWA.
2. Riserva il nome `MailCripty` (se occupato, prova `MailCripty Mail`).

## Passo 3 — Copia i tre valori di identità

Prodotto → Identità dell'app. Annota:

| Partner Center | Valore da usare |
| --- | --- |
| Package/Identity/Name | `MSIX_IDENTITY_NAME` |
| Package/Identity/Publisher | `MSIX_PUBLISHER` (formato `CN=...`) |
| Package/Properties/PublisherDisplayName | `MSIX_PUBLISHER_NAME` |

Questi valori non vanno nel codice: si passano come variabili alla build.

## Passo 4 — Costruisci l'`.appx` (via GitHub Actions, consigliato)

1. Repository → Settings → Secrets and variables → Actions → New repository secret: crea i tre segreti del Passo 3.
2. Actions → workflow "MSIX (Microsoft Store)" → Run workflow (campo versione facoltativo, es. `1.0.3`).
3. A fine esecuzione scarica l'artifact `MailCripty-MSIX-<versione>`: contiene `MailCripty-<versione>-x64.appx`.

Il Windows SDK (`makeappx.exe`) viene installato dal workflow in automatico.

Alternativa su un PC Windows tuo:

```powershell
npm install
node scripts/make-store-assets.mjs
$env:MSIX_IDENTITY_NAME="..."; $env:MSIX_PUBLISHER="CN=..."; $env:MSIX_PUBLISHER_NAME="MAILCRIPTY"
npm run release:msix -- --version 1.0.3
```

Non firmare il pacchetto con certificati tuoi: si carica così com'è.

## Passo 5 — Invio allo Store

1. Partner Center → prodotto → Invii → Pacchetti: carica l'`.appx`.
2. Compila: categoria (Produttività), fascia d'età, descrizione, almeno 1 screenshot 1366x768, logo Store.
3. Informativa privacy: `https://mailcripty.com/privacy`; sito di supporto: `https://mailcripty.com`.
4. Dichiarazioni: l'app usa Internet; nessun contenuto per adulti; crittografia — dichiara l'uso di crittografia standard (AES/RSA del browser), esente da restrizioni export.
5. Invia alla certificazione. Esito tipico in 24-72 ore.

## Passo 6 — Dopo l'approvazione

- L'app risulta firmata da Microsoft: niente SmartScreen, niente "editore sconosciuto".
- Aggiungerò sul sito (`/desktop`) il pulsante "Scarica dal Microsoft Store" con il link `ms-windows-store://pdp/?productid=<ID>` e la versione web `apps.microsoft.com`, appena mi passi l'ID prodotto.
- Aggiornamenti: `bun run version:bump patch`, rilancia il workflow con la nuova versione, carica il pacchetto. Lo Store distribuisce l'update da solo.

## Cosa faccio io, quando vuoi

1. Aggiungo il pulsante Store nella pagina download e nel footer (serve l'ID prodotto).
2. Disattivo l'auto-update interno quando l'app gira come pacchetto MSIX, così non entra in conflitto con lo Store.
3. Preparo gli screenshot Store alle dimensioni richieste.

## Note tecniche

- La build `.appx` richiede Windows: in questo ambiente `scripts/release-msix.mjs` si ferma e stampa la procedura (uscita 2). Per questo il percorso consigliato è il workflow su runner Windows.
- MSIX gira in container: i dati locali sono separati da quelli della versione zip installata a parte.
- Architettura pubblicata: x64. Per `arm64` si estende `appx.arch` in `electron-builder.yml`.
