# MailCripty Desktop (Windows, macOS, Linux)

Obiettivo: un'app desktop MailCripty installabile, che si apre in una finestra propria con logo e menu, senza barra del browser — esattamente come l'app desktop di Lovable.

## Come funziona

MailCripty è un'app con parte server (login, database, realtime), quindi l'app desktop sarà un guscio nativo Electron che carica il sito già pubblicato (`https://mailcripty.lovable.app`) in una finestra dedicata:

- finestra senza barra indirizzi, con icona e nome MailCripty
- sessione persistente: si resta loggati tra un avvio e l'altro
- i link esterni si aprono nel browser di sistema, la navigazione MailCripty resta dentro l'app
- menu nativo (Copia/Incolla, Ricarica, Zoom, Esci) e scorciatoie standard
- pagina di stato "connessione assente" se manca internet
- aggiornamenti automatici dei contenuti: essendo collegata al sito, l'app mostra sempre l'ultima versione senza reinstallare

## Cosa verrà creato

```text
electron/main.cjs      finestra principale, sicurezza, menu, gestione link
electron/preload.cjs   ponte minimo e sicuro (contextIsolation attivo)
build/icon.png         icona app derivata dal logo MailCripty
```

Più una sezione "Scarica per desktop" nella pagina pubblica e nel footer, con i link ai pacchetti Windows/macOS/Linux.

## Sicurezza

`contextIsolation: true`, `nodeIntegration: false`, nessuna esecuzione di codice remoto privilegiata, navigazione limitata al dominio MailCripty. La crittografia end-to-end resta invariata: le chiavi restano nel client, il server continua a vedere solo blob cifrati.

## Pacchetti generati

Compilazione con `@electron/packager` dalla sandbox:

- Windows x64 → `.zip` (eseguibile portatile `MailCripty.exe`)
- macOS x64/arm64 → `.zip` (`.dmg` non generabile qui, richiede macOS)
- Linux x64 → `.tar.gz`

Gli installer firmati (`.exe` setup, `.dmg`, `.deb`/AppImage) richiedono certificati di firma e una pipeline di build dedicata: passo successivo se ti serve la distribuzione ufficiale senza avvisi di "editore sconosciuto".

## Passi

1. Aggiungere `electron` e `@electron/packager` come dipendenze di sviluppo.
2. Creare `electron/main.cjs` e `electron/preload.cjs` con la configurazione sopra.
3. Generare l'icona app dal logo esistente.
4. Impacchettare Windows, macOS e Linux e fornirti gli archivi da scaricare.
5. Aggiungere la sezione download sul sito.
