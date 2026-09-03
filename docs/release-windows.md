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
6. **Firma Ed25519** del manifest `versione|win32|sha256`.

## Secret richiesti (Workspace Settings → Build Secrets)

| Nome | Serve per |
| --- | --- |
| `WINDOWS_CERT_P12_BASE64` | certificato code signing (.p12 in base64, una riga) |
| `WINDOWS_CERT_PASSWORD` | password del certificato |
| `WINDOWS_CERT_TIMESTAMP_URL` *(opz.)* | default `http://timestamp.digicert.com` |
| `DESKTOP_UPDATE_PRIVATE_KEY` | chiave Ed25519 PKCS#8 base64 per firmare il manifest |

Nessuno di questi valori sta nel repository: vengono letti dall'ambiente,
scritti solo in una directory temporanea e cancellati a fine build.
Se mancano, la pipeline **non fallisce**: produce il pacchetto non firmato e
lo segnala nel log (comportamento attuale).

Dettagli sul certificato: vedi [`docs/code-signing.md`](./code-signing.md).

## Pubblicazione

1. Apri `/admin/versioni`, crea la versione (es. `1.0.3`) con le note.
2. Carica lo zip nella colonna **Windows**.
3. Incolla la **firma Ed25519** stampata dallo script.
4. Ripeti per macOS/Linux, poi **Pubblica ora**.

Le app desktop già installate vedono l'aggiornamento al controllo successivo
o subito da *Aiuto → Controlla aggiornamenti*.
