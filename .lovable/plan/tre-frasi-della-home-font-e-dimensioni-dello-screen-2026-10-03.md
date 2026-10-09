# Tre frasi della home: font e dimensioni dello screen

## Cosa cambierai

Nella sezione "Il Problema" della home, le tre frasi prendono l'aspetto del titolo nello screen:

- **stesso carattere**: JetBrains Mono in grassetto, spaziatura stretta (adesso è un sans normale, più leggero)
- **tutte e tre alla stessa grandezza** (nello screen le righe sono tutte uguali)
- la seconda frase va su **due righe**, con il capo dopo la virgola
- la terza frase scrive **"Chiudi la porta delle tue emails."** (con la s)
- colori come adesso: prime due chiare, terza nel colore del tema

```text
Privacy sempre meno rispettata.
A.I. sempre più potenti,
a volte fuori controllo.
Chiudi la porta delle tue emails.
[ Crea il tuo account sicuro ]
```

## Grandezza

Nello screen le lettere sono alte circa 36 pixel, cioè un carattere di circa 45 pixel. Userò una grandezza che arriva a 48 pixel nelle finestre larghe e si riduce da sola in quelle più strette: nella tua finestra attuale (858 pixel) sarà circa 37 pixel, il massimo che tiene "Chiudi la porta delle tue emails." su una riga sola senza uscire dal riquadro.

## Dettagli tecnici

- `src/routes/home.tsx`: le tre `<p>` del riquadro usano `font-mono font-bold tracking-tight leading-tight` e la stessa misura `text-[clamp(24px,4.3vw,48px)]`, così le tre righe risultano identiche.
- `src/lib/i18n-home.ts`: la chiave `home.problem.alert2` si divide in `alert2a` ("A.I. sempre più potenti,") e `alert2b` ("a volte fuori controllo.") in tutte e 10 le lingue (ogni lingua ha il proprio punto dopo la virgola); `home.problem.alert3` in italiano diventa "Chiudi la porta delle tue emails.", le altre lingue restano invariate.
- Nessun colore scritto a mano: restano i token del tema (`text-foreground`, `text-primary`). Se preferisci la terza frase bianca come lo screen, lo dico e la cambio.

## Verifica

Prova dal vivo a 858 e 1280 pixel: carattere JetBrains Mono in grassetto, quattro righe nell'ordine giusto, nessun a capo indesiderato e niente testo che esce dal riquadro; poi controllo che il sito si costruisca senza errori.
