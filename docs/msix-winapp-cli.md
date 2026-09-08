# MSIX con winapp CLI (Microsoft, anteprima pubblica)

`winapp` è lo strumento a riga di comando ufficiale Microsoft, open source
(licenza MIT, <https://github.com/microsoft/winappCli>) e attualmente in
**anteprima pubblica**: gestisce Windows SDK, manifesti, identità, certificati
e la creazione dei pacchetti MSIX per qualsiasi framework, Electron incluso.

Poiché è sperimentale, in MailCripty convive con la pipeline esistente e non la
sostituisce:

| Comando | Strumento | Uso |
| --- | --- | --- |
| `bun run release:msix` | electron-builder + makeappx (Windows SDK) | via ufficiale attuale per il Partner Center |
| `bun run release:winapp` | winapp CLI | via alternativa, per confronto e per il futuro |

## Requisiti

- Windows 10/11 (winapp CLI non gira su Linux/macOS).
- Node 20+. Il pacchetto npm `@microsoft/winappcli` è Windows-only e per questo
  **non** è tra le dipendenze del progetto: lo script lo invoca con `npx --yes`.
- In alternativa: `winget install Microsoft.winappcli --source winget`.

## Uso locale

```powershell
bun run assets:store
$env:MSIX_IDENTITY_NAME  = "12345Nome.MailCripty"
$env:MSIX_PUBLISHER      = "CN=ABCD1234-..."
$env:MSIX_PUBLISHER_NAME = "MAILCRIPTY"
bun run release:winapp -- --versione 1.0.3
```

Risultato: `electron-release/MailCripty-1.0.3-winapp-x64.msix`, non firmato,
pronto per il caricamento nel Partner Center (la firma la applica Microsoft).

Opzioni:

Lo script parla italiano e, se mancano versione o dati di pubblicazione, li
chiede a schermo (le domande si disattivano con `--senza-domande`).

Opzioni:

- `--versione 1.0.3` forza la versione (default: quella di `package.json`).
- `--certificato-prova` genera e installa un certificato di prova e firma il
  pacchetto: serve solo a installarlo su questo computer con un doppio clic,
  **non** è caricabile nello Store.
- `--salta-build` riusa `electron-release/win-unpacked` già presente.
- `--senza-domande` non chiede nulla: usa variabili d'ambiente e valori predefiniti.

Le vecchie opzioni inglesi (`--version`, `--dev-cert`, `--skip-build`) restano valide.

## Cosa fa lo script

1. `electron-builder --win dir --x64` produce la cartella applicativa non impacchettata.
2. `winapp manifest generate` scrive `Package.appxmanifest` con identità, editore
   e versione a quattro cifre.
3. `winapp cert generate` (solo con `--certificato-prova`).
4. `winapp pack` crea l'MSIX; con `--dev-cert` lo firma.

## CI

Il workflow `MSIX (Microsoft Store)` contiene il job `build-msix-winapp` che
esegue la stessa pipeline su runner Windows e pubblica l'`.msix` come artifact,
accanto all'`.appx` del job storico. L'identità arriva dai secret del
repository (`MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER`, `MSIX_PUBLISHER_NAME`).

## Limiti noti

- Progetto in anteprima: comandi e flag possono cambiare tra una release e l'altra.
- La build non è verificabile su Linux/macOS: la validazione avviene in CI su Windows.
- Finché winapp resta sperimentale, la release ufficiale continua a usare
  `bun run release:msix`.
