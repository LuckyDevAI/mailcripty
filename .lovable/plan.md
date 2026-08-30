# Fix a capo del sottotitolo hero

Attualmente la prima riga termina con "Le" e "chiavi" finisce a capo, perché il bilanciamento automatico non spezza dove serve.

## Modifica

In `src/lib/i18n.tsx` (testo italiano `hero.desc`) inserire un'interruzione di riga esplicita dopo la prima frase:

```text
Posta elettronica con cifratura end-to-end reale.
Le chiavi si generano nel tuo browser: il server custodisce soltanto blob cifrati che nessuno può leggere.
Nemmeno noi.
```

Il paragrafo in `src/routes/index.tsx` ha già `whitespace-pre-line`, quindi i ritorni a capo vengono rispettati. In più si disattiva il bilanciamento automatico su quel paragrafo, così le righe restano esattamente come scritte.
