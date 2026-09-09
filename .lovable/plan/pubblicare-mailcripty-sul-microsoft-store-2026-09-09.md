# Pubblicare MailCripty sul Microsoft Store

Sì, si può fare. È anche la strada migliore: nello Store è **Microsoft a firmare
l'app**, quindi sparisce per sempre l'avviso "editore sconosciuto" senza comprare
un certificato.

## Cosa serve da parte tua

1. Un account sviluppatore Microsoft (Partner Center): costo una tantum, circa
   19 USD per persona fisica, 99 USD per società. Nessun rinnovo annuale.
   Se non sai se ce l'hai: entra su partner.microsoft.com/dashboard con il tuo
   account Microsoft; se ti chiede di registrarti, non ce l'hai ancora.
2. Dopo la registrazione, riservi il nome "MailCripty" e copi tre valori di
   identità dell'app che Partner Center ti mostra. Quei tre valori servono a me
   (non sono segreti pericolosi, ma li tratto come impostazioni del progetto).

Senza account e senza quei tre valori il pacchetto può essere generato solo in
versione di prova, non inviabile allo Store.

## Cosa faccio io

1. Porto la versione dell'app a 1.0.3 e aggiorno la nota di rilascio.
2. Preparo icone e immagini richieste dallo Store (tutte le misure obbligatorie)
   e verifico che la generazione del pacchetto funzioni.
3. Aggiorno la guida di pubblicazione con i passaggi reali di Partner Center
   così come sono oggi: creazione prodotto, riserva nome, scheda descrittiva,
   informazioni su privacy e cifratura, invio del pacchetto.
4. Aggiungo alla guida la parte spesso dimenticata: dichiarazione di uso della
   crittografia (export compliance), URL della privacy policy e istruzioni di
   test per i revisori Microsoft, che con un'app di posta cifrata chiedono
   sempre un account di prova.
5. Preparo un account di test da indicare ai revisori.

## Ordine dei passaggi

```text
1. Tu: verifichi/crei l'account Partner Center
2. Tu: riservi il nome "MailCripty" e mi passi i 3 valori di identità
3. Io: genero il pacchetto .appx della versione 1.0.3
4. Tu: carichi il pacchetto e compili la scheda seguendo la guida
5. Microsoft: revisione (in genere da 1 a 3 giorni) e firma
```

## Dettagli tecnici

- La pipeline MSIX esiste già: `scripts/make-store-assets.mjs`,
  `scripts/release-msix.mjs`, `scripts/lib/windows-sdk.mjs` e il workflow
  `.github/workflows/msix.yml`. Il Windows SDK viene installato da solo.
- Le tre variabili sono `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER`,
  `MSIX_PUBLISHER_NAME`, da impostare come secret nel repository o come
  variabili d'ambiente per la build locale.
- Output atteso: `electron-release/MailCripty-1.0.3-x64.appx`.
- La guida vive in `docs/msix-microsoft-store.md` e verrà ampliata con le
  sezioni su export compliance, note per i revisori e checklist finale.
- Il canale di aggiornamento automatico attuale resta valido per chi installa
  l'`.exe`; le installazioni dallo Store si aggiornano tramite lo Store.

## Cosa resta bloccato senza di te

Il numero 2 dell'elenco: i tre valori di identità li può leggere solo chi entra
nel tuo Partner Center.
