# MailCripty su Microsoft Store (pacchetto MSIX firmato da Microsoft)

Questa è la via che elimina definitivamente l'avviso **"editore sconosciuto"**
senza acquistare un certificato Authenticode: nel Microsoft Store la firma la
applica **Microsoft** al momento della pubblicazione.

Costo: account sviluppatore Microsoft, ~19 USD una tantum (individuale) o
~99 USD (società). Nessun costo ricorrente.

## 1. Account e identità dell'app

1. Registra l'account su <https://partner.microsoft.com/dashboard> (Windows &
   Xbox → Registrazione sviluppatore).
2. Crea un nuovo prodotto **App MSIX/PWA** e riserva il nome `MailCripty`.
3. Apri **Prodotto → Identità dell'app** e annota i tre valori:

   | Partner Center | Variabile |
   | --- | --- |
   | Package/Identity/Name | `MSIX_IDENTITY_NAME` (es. `12345MAILCRIPTY.MailCripty`) |
   | Package/Identity/Publisher | `MSIX_PUBLISHER` (es. `CN=A1B2C3D4-...`) |
   | Package/Properties/PublisherDisplayName | `MSIX_PUBLISHER_NAME` (es. `MAILCRIPTY`) |

Questi valori non stanno nel repository: si passano come variabili d'ambiente
alla build.

## 2. Build del pacchetto in CI (consigliato, zero passaggi manuali)

Il workflow **`.github/workflows/msix.yml`** gira su runner Windows e fa tutto:
dipendenze, icone Store, Windows SDK, pacchetto `.appx`.

1. Repository → **Settings → Secrets and variables → Actions**, aggiungi:
   `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER`, `MSIX_PUBLISHER_NAME`.
2. **Actions → MSIX (Microsoft Store) → Run workflow** (campo versione
   facoltativo), oppure pubblica un tag `v1.0.3`.
3. A fine esecuzione scarica l'artifact `MailCripty-MSIX-<versione>`.

`makeappx.exe` non richiede alcuna preparazione: `scripts/lib/windows-sdk.mjs`
lo cerca nei percorsi standard del Windows SDK e, se manca, lo installa da solo
(winget → choco → `winsdksetup.exe` in modalità silenziosa).

### Build locale su Windows

```powershell
npm install
node scripts/make-store-assets.mjs          # icone + asset Store in build/appx
$env:MSIX_IDENTITY_NAME="12345MAILCRIPTY.MailCripty"
$env:MSIX_PUBLISHER="CN=A1B2C3D4-...."
$env:MSIX_PUBLISHER_NAME="MAILCRIPTY"
npm run release:msix -- --version 1.0.3
```

Output: `electron-release/MailCripty-1.0.3-x64.appx`.

Opzioni utili:

| Variabile / flag | Effetto |
| --- | --- |
| `MAKEAPPX_PATH` | usa un `makeappx.exe` specifico, salta la ricerca |
| `--skip-sdk-install` | non installa nulla: se l'SDK manca, errore immediato |

Il pacchetto **non va firmato** con un certificato proprio: caricalo così com'è.

## 3. Pubblicazione

1. Partner Center → il prodotto → **Invii → Pacchetti**: carica l'`.appx`.
2. Compila Proprietà (categoria *Produttività*), Età, Descrizione Store,
   screenshot e informativa privacy (`https://mailcripty.com/privacy`).
3. Invia alla certificazione. Approvazione tipica: 24–72 ore.

Dopo l'approvazione l'app è installabile con un clic dal Store e da link
diretto `ms-windows-store://pdp/?productid=<ID>`: Windows la considera firmata
da Microsoft, quindi **nessun SmartScreen e nessun "editore sconosciuto"**.

## 4. Aggiornamenti

- Ogni nuova versione: `bun run version:bump patch`, poi ripeti il punto 2 con
  la nuova `--version` e carica il nuovo pacchetto. Lo Store distribuisce
  l'aggiornamento automaticamente.
- L'auto-update interno (manifest `/api/public/desktop-version`, firma Ed25519)
  resta valido **solo** per la distribuzione zip fuori dallo Store: i pacchetti
  MSIX si aggiornano tramite lo Store, non vanno sovrascritti dall'app.

## 5. Limiti noti

- MSIX gira in container: i dati dell'app finiscono nella cartella virtualizzata
  del pacchetto. La sessione resta persistente, ma non è condivisa con la
  versione zip installata a parte.
- Architettura: si pubblica `x64`. Un target `arm64` si aggiunge alla voce
  `appx.arch` di `electron-builder.yml` quando serve.
- La build MSIX non è eseguibile in questa sandbox: `scripts/release-msix.mjs`
  su Linux stampa la procedura ed esce con codice 2.
