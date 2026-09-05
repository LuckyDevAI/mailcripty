# Pagina Contatti protetta con Cloudflare Turnstile

## Cosa manca oggi

Non esiste un modulo contatti: chi vuole scriverti trova solo un link che apre il programma di posta (`mailto:info@mailcripty.com`). Chi usa la webmail del browser o è su un computer senza posta configurata resta a mani vuote.

Le due porte pubbliche già attive — registrazione e chat di supporto — non hanno oggi nessuna verifica anti-robot: la chat di supporto in particolare consuma crediti A.I. a ogni richiesta, senza limiti.

## Cosa farò

1. **Nuova pagina /contatti** — modulo con Nome, Email, Oggetto (motivo: informazioni, piani, Enterprise, problema tecnico, privacy/GDPR) e Messaggio. Grafica coerente col resto del sito, tradotta in tutte le lingue già presenti. Link nel footer e pulsante "Scrivici" al posto del solo `mailto` nella scheda Enterprise (il `mailto` resta come alternativa).

2. **Verifica Cloudflare Turnstile** — il modulo mostra il widget Turnstile (invisibile nella maggior parte dei casi) e il messaggio parte solo se il server conferma il gettone con Cloudflare. Stessa verifica applicata alla registrazione e alla chat di supporto.

3. **Consegna del messaggio** — la mail arriva a info@mailcripty.com con l'indirizzo del mittente come "Rispondi a", usando il sistema di posta già configurato del progetto. All'utente compare una conferma a schermo.

4. **Controlli oltre al captcha** — campo trappola invisibile, limite di invii ravvicinati dallo stesso browser, e validazione dei campi sia a schermo sia sul server (lunghezze massime, email valida).

5. **Testi legali** — riga sotto il modulo con il rimando alla Privacy e la menzione di Cloudflare Turnstile; aggiunta della stessa voce nella pagina Privacy e in quella Cookie, perché è un servizio esterno.

## Cosa serve da te

Due valori dal pannello Cloudflare (Turnstile → Add site, dominio `mailcripty.com`, tipo "Managed"):
- la **chiave del sito** (pubblica, la metto nel codice);
- la **chiave segreta**, che ti chiederò con il modulo sicuro al momento giusto.

Finché non me le dai, la verifica resta disattivata e il modulo funziona comunque con gli altri controlli, così la pagina è subito online.

## Dettagli tecnici

- `src/routes/contatti.tsx`: route pubblica con `head()` dedicato (title, description, og/twitter), form controllato, `<div class="cf-turnstile">` caricato con lo script `challenges.cloudflare.com/turnstile/v0/api.js` tramite `<link>`/`<script>` nel `head` della rotta.
- `src/lib/security-headers.ts`: aggiungere `challenges.cloudflare.com` a `script-src` e `frame-src` della CSP.
- `src/lib/turnstile.server.ts`: `verifyTurnstile(token, ip)` → POST a `https://challenges.cloudflare.com/turnstile/v0/siteverify` con `TURNSTILE_SECRET_KEY`; se il segreto manca ritorna `{ ok: true, skipped: true }`.
- `src/lib/contact.functions.ts`: `sendContactMessage` (`createServerFn` POST, nessuna auth) con `inputValidator` Zod (nome ≤100, email ≤255, oggetto enum, messaggio ≤2000, honeypot vuoto), verifica Turnstile, invio via `sendTemplateEmail` con nuovo template `contact` in `src/lib/email-templates/` + registrazione in `registry.ts`, `replyTo` = email del mittente.
- `src/routes/api/support-chat.ts`: richiedere il token Turnstile nel body e verificarlo prima di chiamare il gateway A.I.; `src/routes/index.tsx` (registrazione): token verificato in una server function prima del `signUp`.
- Chiave pubblica in `VITE_TURNSTILE_SITE_KEY`, segreto `TURNSTILE_SECRET_KEY` via `add_secret`.
- `src/lib/i18n.tsx`: nuove chiavi `contact.*` in tutte le lingue; voce nel footer (`SiteFooter.tsx`).
