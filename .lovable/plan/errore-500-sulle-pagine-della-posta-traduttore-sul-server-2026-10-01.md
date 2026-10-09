## Errore 500 sulle pagine della posta (traduttore sul server)

La segnalazione riguarda il guasto già corretto e pubblicato poco fa: il traduttore locale finiva nella parte server e mandava in crash le pagine. Nel codice attuale il traduttore viene caricato solo nel browser.

### Cosa farò
1. Costruire la versione di produzione e controllare che la parte server non contenga più il traduttore.
2. Se ne resta traccia (es. tramite altri file collegati), isolarlo del tutto: il pulsante Traduci verrà caricato solo dopo l'apertura della pagina nel browser.
3. Controllare che mailcripty.com risponda senza errori sulle pagine principali.
4. Chiudere la segnalazione nel monitoraggio come risolta (o "già superata" se il controllo conferma che era precedente al fix).

### Dettagli tecnici
- `src/lib/localTranslate.ts` usa già `import.meta.env.SSR ? null : await import("@huggingface/transformers")`.
- Verifica: `vite build` e ricerca di `onnxruntime`/`transformers` nel bundle server.
- Fallback: `MailTranslate` caricato con `React.lazy` dentro `<ClientOnly>` in `mailcripty.tsx`.
