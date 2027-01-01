# Pipeline di rilascio Windows (firma automatica)

Un solo comando produce il pacchetto Windows firmato, con SHA-256 e firma di
aggiornamento pronti per il pannello `/admin/versioni`.

```bash
bun run release:win -- --version 1.0.3
# oppure: node scripts/release-windows.mjs --version 1.0.3
```

Senza `--version` viene usata la `version` di `package.json`.

## Cosa fa

1. **Packaging** del guscio Electron (`@electron/packager`, win32 x64).
2. **Firma Authenticode** di `MailCripty.exe` tramite `scripts/sign-windows.mjs`.
3. **Inclusione** di `Installa-MailCripty.bat` / `Disinstalla-MailCripty.bat`.
4. **Zip** in `electron-dist/MailCripty-Windows-Installer-<versione>.zip`.
5. **SHA-256** dello zip.
6. **Firma Ed25519** e, se configurata, **ML-DSA-87** del manifest `versione|win32|sha256`.

## Secret richiesti (Workspace Settings → Build Secrets)

| Nome | Serve per |
| --- | --- |
| `WINDOWS_CERT_P12_BASE64` | certificato code signing (.p12 in base64, una riga) |
| `WINDOWS_CERT_PASSWORD` | password del certificato |
| `WINDOWS_CERT_TIMESTAMP_URL` *(opz.)* | default `http://timestamp.digicert.com` |
| `DESKTOP_UPDATE_PRIVATE_KEY` | chiave Ed25519 PKCS#8 base64 per firmare il manifest |
| `DESKTOP_UPDATE_PQ_PRIVATE_KEY` | chiave ML-DSA-87 PKCS#8 base64, per la firma post-quantistica (Node.js 24+) |

Nessuno di questi valori sta nel repository: vengono letti dall'ambiente,
scritti solo in una directory temporanea e cancellati a fine build.
Se mancano, la pipeline **non fallisce**: produce il pacchetto non firmato e
lo segnala nel log (comportamento attuale).

Dettagli sul certificato: vedi [`docs/code-signing.md`](./code-signing.md).

## Pubblicazione

1. Apri `/admin/versioni`, crea la versione (es. `1.0.3`) con le note.
2. Carica lo zip nella colonna **Windows**.
3. Incolla la **firma di rilascio** stampata dallo script e, a doppia firma attiva,
   la **firma di approvazione** (vedi sotto). Il pannello le verifica prima di pubblicare.
4. Ripeti per macOS/Linux, poi **Pubblica ora**.

Le app desktop già installate vedono l'aggiornamento al controllo successivo
o subito da *Aiuto → Controlla aggiornamenti*.

## Doppia firma degli aggiornamenti

L'app desktop pretende due firme Ed25519 dello stesso testo `versione|piattaforma|sha256`,
fatte con chiavi diverse: **rilascio** (`DESKTOP_UPDATE_PRIVATE_KEY`) e **approvazione**
(chiave offline, mai su GitHub, server o secret). Le chiavi pubbliche stanno in
`electron/update-keys.json`. La chiave di approvazione è **già configurata**, quindi la
doppia firma è attiva: un pacchetto con una sola firma non viene pubblicato né accettato.

Impronta della chiave di approvazione (per riconoscere quella giusta):
`fa3d89b517a724b5ec2b29a527126e83a2cd820e6a301db22e23ecd96bdade82`

La chiave privata resta solo offline su un computer fidato, con copia di sicurezza.
Per sostituirla (rotazione) si genera una coppia nuova e si incolla la nuova pubblica in
`approval`, lasciando la vecchia finché le app installate non l'hanno entrambe:

```bash
openssl genpkey -algorithm ed25519 -out approvazione-private.pem   # resta offline, con copia
openssl pkey -in approvazione-private.pem -pubout -outform DER | openssl base64 -A   # va in "approval"
```

Solo le app installate da una versione compilata dopo l'inserimento della chiave pretendono
due firme. Quelle precedenti continuano a verificare la prima.

A ogni rilascio, per ogni piattaforma, si firma il testo mostrato in `/admin/versioni`.
Su Linux o macOS:

```bash
printf '%s' '1.0.3|win32|<sha256>' > testo.txt
openssl pkeyutl -sign -rawin -inkey approvazione-private.pem -in testo.txt | openssl base64 -A
```

Su Windows 11, in PowerShell (con OpenSSL installato da winget):

```powershell
$openssl = "$env:ProgramFiles\OpenSSL-Win64\bin\openssl.exe"
Set-Content -NoNewline -Path testo.txt -Value '1.0.3|win32|<sha256>'
& $openssl pkeyutl -sign -rawin -inkey approvazione-private.pem -in testo.txt | Out-File -NoNewline firma.txt
Get-Content .\firma.txt
```

Prima di firmare, chi approva ricalcola da sé lo SHA-256 del pacchetto.

## Firme post-quantistiche (ML-DSA-87)

Si aggiungono alle due Ed25519, non le sostituiscono: a regime ogni pacchetto ha quattro
firme dello stesso testo. ML-DSA-87 è il livello richiesto da CNSA 2.0; rispetto a LMS/XMSS
non obbliga a tenere il conto delle firme già fatte. Il contesto FIPS 204 è
`mailcripty-desktop-update`.

**Stato: predisposte, non attive.** In `electron/update-keys.json` gli elenchi `releasePq` e
`approvalPq` sono vuoti. Vanno riempiti insieme, e serve OpenSSL 3.5 o successivo:

```bash
# rilascio: la privata va nel secret DESKTOP_UPDATE_PQ_PRIVATE_KEY
openssl genpkey -algorithm ML-DSA-87 -out rilascio-pq-private.pem
openssl pkey -in rilascio-pq-private.pem -outform DER | openssl base64 -A            # secret
openssl pkey -in rilascio-pq-private.pem -pubout -outform DER | openssl base64 -A    # "releasePq"

# approvazione: su un computer offline, con copia di sicurezza, mai in un secret
openssl genpkey -algorithm ML-DSA-87 -out approvazione-pq-private.pem
openssl pkey -in approvazione-pq-private.pem -pubout -outform DER | openssl base64 -A  # "approvalPq"
```

Passaggio:

1. Inserire le due chiavi pubbliche e compilare una nuova versione desktop.
2. Pubblicarla con tutte e quattro le firme. Le app già installate controllano solo le due
   Ed25519 e ignorano le altre: è così che ricevono in anticipo le chiavi nuove.
3. Da quella versione in avanti l'app rifiuta un aggiornamento senza le quattro firme. Perdere
   una chiave privata obbliga quindi a far scaricare l'app a mano dal sito.

Firma di approvazione post-quantistica, per ogni piattaforma:

```bash
openssl pkeyutl -sign -rawin -inkey approvazione-pq-private.pem -in testo.txt \
  -pkeyopt context-string:mailcripty-desktop-update | openssl base64 -A
```

Lo script Windows calcola da solo la firma post-quantistica di rilascio; per macOS e Linux si
usa lo stesso comando con `rilascio-pq-private.pem`.

Il verificatore dentro l'app è `electron/vendor/ml-dsa.cjs`, rigenerato con
`bun run desktop:ml-dsa` quando si aggiorna `@noble/post-quantum`.

## Certificato gratuito: opzioni reali (aggiornato 2026)

| Opzione | Costo | Elimina l'avviso "editore sconosciuto"? | Requisiti |
| --- | --- | --- | --- |
| **Microsoft Store (MSIX)** | account sviluppatore ~19 USD una tantum | **Sì** — firma Microsoft | pubblicazione dell'app nello Store |
| **SignPath Foundation** | gratis | Sì (certificato OV) | sorgente pubblico open source su GitHub |
| **Azure Artifact Signing** | ~10 USD/mese | Sì | verifica organizzazione (3+ anni) |
| **Self-signed** | gratis | **No** | solo test interni |

MailCripty è closed source: SignPath Foundation è applicabile solo aprendo il
sorgente del client desktop Electron.

## Fase 1 — firma self-signed (validazione pipeline)

```bash
node scripts/make-dev-cert.mjs
# esporta le due variabili stampate a video, poi:
node scripts/release-windows.mjs --version 1.0.3
```

`scripts/make-dev-cert.mjs` genera un `.p12` self-signed **fuori dal
repository** (cartella temporanea) con password casuale. Serve solo a
verificare che la catena packaging → firma → zip → SHA-256 → Ed25519
funzioni: Windows continuerà a mostrare l'avviso.

Su Linux/macOS senza `osslsigncode` installato, `scripts/sign-windows.mjs`
lo esegue automaticamente con `nix run nixpkgs#osslsigncode`.

**Non caricare mai il certificato self-signed nei build secret di produzione.**

## Verifica di integrità pubblica

Finché non c'è un certificato riconosciuto, l'integrità si verifica con
l'impronta SHA-256 mostrata sulla pagina di download (copiabile con un clic) e
servita da `/api/public/desktop-version`. Le impronte stanno in
`src/lib/desktop-checksums.ts` e vanno aggiornate a ogni rilascio.

```
Windows : certutil -hashfile MailCripty-Windows-Installer.zip SHA256
macOS   : shasum -a 256 MailCripty-macOS.zip
Linux   : sha256sum MailCripty-linux.tar.gz
```
