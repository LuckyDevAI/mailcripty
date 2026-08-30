# Firma del client desktop MailCripty (Windows)

Obiettivo: eliminare l'avviso SmartScreen ("app non riconosciuta") firmando
`MailCripty.exe` con un certificato di code signing, **senza mai salvare
certificato o password nel repository**.

## 1. Certificato

Acquista un certificato **Code Signing** a nome della tua azienda/ditta:

- **OV** (~200-400 €/anno): la reputazione SmartScreen si costruisce nel tempo.
- **EV** (~350-600 €/anno): SmartScreen sparisce subito; spesso richiede un token HSM.

Esporta il certificato in formato `.pfx` / `.p12` (chiave privata inclusa).

## 2. Caricamento come build secret (mai nel repo)

Converti il file `.p12`/`.pfx` in una stringa base64 **a riga singola**
(l'a-capo finale romperebbe la decodifica):

```powershell
# Windows (PowerShell)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("percorso\codesign.p12")) |
  Out-File -FilePath cert_base64.txt -NoNewline
```

```bash
# macOS / Linux
base64 -w 0 percorso/codesign.p12 > cert_base64.txt   # macOS: base64 -i codesign.p12 -o cert_base64.txt
```

Poi in **Workspace Settings -> Build Secrets** aggiungi:

| Nome | Valore |
| --- | --- |
| `WINDOWS_CERT_P12_BASE64` | contenuto di `cert_base64.txt` (una riga) |
| `WINDOWS_CERT_PASSWORD` | password del certificato |
| `WINDOWS_CERT_TIMESTAMP_URL` *(opzionale)* | default `http://timestamp.digicert.com` |

I build secret vivono a livello di workspace, sono cifrati e vengono iniettati
solo come variabili d'ambiente durante la build: non compaiono nel codice, nei
commit, nel bundle client né nei log dell'app.

Dopo il caricamento **cancella i file locali** (`codesign.p12`, `cert_base64.txt`).

## 3. Firma in fase di build

```bash
node scripts/sign-windows.mjs electron-release/MailCripty-win32-x64/MailCripty.exe
```

Comportamento dello script:

- legge i secret dall'ambiente; se mancano, **non fallisce** e lascia il binario
  non firmato (come oggi);
- scrive il `.p12` in una directory temporanea di sistema (fuori dal repo, permessi `600`);
- firma in SHA-256 con marca temporale RFC 3161 (la firma resta valida anche
  dopo la scadenza del certificato), usando `signtool` su Windows e
  `osslsigncode` su Linux/macOS;
- cancella sempre certificato e directory temporanea, anche in caso di errore.

Nel sandbox `osslsigncode` si ottiene con `nix run nixpkgs#osslsigncode -- ...`.

## 4. Verifica

```bash
osslsigncode verify electron-release/MailCripty-win32-x64/MailCripty.exe
```

Su Windows: tasto destro sull'exe -> Proprietà -> **Firme digitali**.

## macOS (facoltativo, in futuro)

Stessa logica con i secret `APPLE_CERT_P12_BASE64`, `APPLE_CERT_PASSWORD`,
`APPLE_TEAM_ID`, `APPLE_ID`, `APPLE_APP_PASSWORD` per firma + notarizzazione.
