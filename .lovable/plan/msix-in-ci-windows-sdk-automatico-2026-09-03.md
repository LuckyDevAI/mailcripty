# MSIX in CI: Windows SDK automatico

Oggi `release:msix` presuppone che `makeappx.exe` sia già presente sulla macchina
e, se manca, stampa istruzioni manuali. L'obiettivo è che la stessa build funzioni
in CI senza alcun passaggio a mano.

## Come funzionerà

1. Lo script cerca `makeappx.exe` da solo nei percorsi standard del Windows SDK
   (`C:\Program Files (x86)\Windows Kits\10\bin\<versione>\x64`), scegliendo la
   versione più recente, e nella variabile `PATH`.
2. Se non lo trova, lo installa automaticamente senza intervento:
   - prima via `winget install Microsoft.WindowsSDK.10.0.22621` (presente sui
     runner Windows di GitHub e su Windows 11);
   - in alternativa via `choco install windows-sdk-10-version-2104-windowssdk`;
   - come ultima risorsa, scarica `winsdksetup.exe` da Microsoft e lo esegue in
     modalità silenziosa installando solo il componente di packaging.
3. Trovato o installato, la sua cartella viene aggiunta al `PATH` del processo e
   la build electron-builder parte normalmente.
4. Su Linux/macOS il messaggio resta, ma indica il workflow CI da usare invece
   della procedura manuale.

## Workflow CI incluso

Viene aggiunto un workflow GitHub Actions (`.github/workflows/msix.yml`) che gira
su runner Windows, si avvia a mano o al tag di versione, installa le dipendenze,
genera le icone Store, esegue `release:msix` e pubblica il pacchetto `.appx` come
artifact scaricabile. L'identità Partner Center arriva dai secret del repository
(`MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER`, `MSIX_PUBLISHER_NAME`), quindi nulla di
riservato finisce nel codice.

Con questo, un rilascio Store si riduce a: lanciare il workflow, scaricare
l'artifact, caricarlo nel Partner Center.

## Dettagli tecnici

- Nuovo modulo `scripts/lib/windows-sdk.mjs` con `ensureMakeAppx()`: ricerca,
  installazione, ritorno del percorso; usato da `scripts/release-msix.mjs`.
- Ordine di ricerca: `MAKEAPPX_PATH` (override esplicito) → `PATH` →
  `Windows Kits\10\bin\*\x64` ordinati per versione decrescente.
- Installazioni eseguite con `--accept-package-agreements --disable-interactivity`
  (winget) e `-y --no-progress` (choco); ogni tentativo fallito passa al
  successivo, con log chiaro di quale via ha funzionato.
- Il download diretto usa l'installer ufficiale `winsdksetup.exe` con
  `/features OptionId.MSIXPackagingTool OptionId.WindowsSoftwareLogoToolkit /quiet /norestart`.
- Flag `--skip-sdk-install` per ambienti dove l'installazione è vietata: lo script
  fallisce subito con messaggio esplicito invece di tentare l'installazione.
- `docs/msix-microsoft-store.md` aggiornato: sezione CI al posto della procedura
  manuale, con la lista dei secret da configurare.
- La build MSIX non è verificabile in questa sandbox Linux; la validazione
  effettiva avviene alla prima esecuzione del workflow su runner Windows.
