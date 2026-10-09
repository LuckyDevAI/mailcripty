# Banda d'avviso nella sezione «Il Problema»

Nella pagina di presentazione (`/home`), sotto la frase della cartolina postale e sopra le tre carte, compare una banda d'avviso con le tre frasi richieste e un pulsante per creare l'account.

## Cosa vedrà l'utente

```text
Il Problema: l'illusione della sicurezza via email
Inviare un'email tradizionale equivale a spedire una cartolina postale: ...

+--------------------------------------------------------------+
|  Privacy sempre meno rispettata.                             |
|  A.I. sempre più potenti, a volte fuori controllo.           |
|  Chiudi la porta delle tue email.                            |
|                                                              |
|  [ Crea il tuo account sicuro ]                              |
+--------------------------------------------------------------+

[Fatture e coordinate bancarie]  [Accordi e NDA]  [Dati personali e documenti]
```

- Le tre frasi sono in sequenza, una per riga, con «Chiudi la porta delle tue email» in grassetto e nel colore principale del tema.
- La banda è un riquadro con bordo colorato e sfondo leggermente sfumato, costruito con i colori del tema: si adatta automaticamente a ogni tema scelto (chiaro, scuro, Royal Gold, Orange Moon).
- Sotto le frasi c'è il pulsante dorato **Crea il tuo account sicuro**, che porta alla registrazione (stesso pulsante già presente in cima alla pagina).
- Le tre carte esistenti restano esattamente dove sono, invariate.

## Traduzioni

Le tre frasi vengono scritte in tutte e 11 le lingue del sito (inglese, italiano, spagnolo, francese, tedesco, portoghese, russo, cinese, hindi, bengalese). Il pulsante riusa la scritta già esistente «Crea il tuo account sicuro» nella lingua scelta.

## Dettagli tecnici

- `src/lib/i18n-home.ts`: tre nuove chiavi `home.problem.alert1`, `home.problem.alert2`, `home.problem.alert3` aggiunte in tutti i dizionari (`it`, `en`, `es`, `fr`, `de`, `pt`, `ru`, `zh`, `hi`, `bn`).
- `src/routes/home.tsx`: nella sezione «Problema», tra il paragrafo `home.problem.desc` e la griglia delle tre carte, si inserisce una `<div>` con le tre frasi (l'ultima con `font-semibold text-primary`) e un `<Button asChild variant="gold" size="lg">` con `<Link to="/">` e testo `t("home.hero.cta1")`.
- Stile della banda con soli token del tema (`border`, `bg-surface-raised`, `text-primary`): nessun colore fisso, così la leggibilità resta garantita in ogni tema e in modalità scura.
- Nessun intervento su database, invio email, pagamenti o Worker Cloudflare.

## Verifica

Controllo nel browser a 1280 px: banda visibile tra la descrizione e le carte, frasi leggibili in italiano e in almeno due altre lingue, pulsante che porta alla registrazione, e la stessa banda con il tema scuro.
