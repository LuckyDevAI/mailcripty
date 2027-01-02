<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

Incoming MIME mail keeps link-preserving plain text for rules, search and replies; preserve original HTML separately in a recipient-key encrypted envelope without changing the external mail's non-E2EE status.
Render original email HTML only through the shared DOMPurify allowlist and an opaque-origin sandboxed iframe with restrictive CSP; allow remote HTTP(S) images only after consent, never remote CSS, scripts or forms, to isolate mail from the app.
Store exact MIME From image-consent preferences in an owner-RLS table, not by domain or device, so the choice follows the account and can be revoked.
Load heavy HTML envelopes only when a message is opened, never in mailbox-list queries, to keep mail lists lightweight.

Incoming mail stores the MIME From address in sender_email and keeps the SMTP envelope sender in external_address, because bounce addresses must not replace the visible sender or reply target.

Temi: l'emoji di una voce in `THEMES` può essere tinta con il campo opzionale `emojiFilter` (filtro CSS applicato solo in `ThemePicker`), così un tema mostra un'icona del colore richiesto (es. Orange Moon = 🌙 con `hue-rotate(-30deg) saturate(3)`) senza dipendere dal colore nativo del font emoji della piattaforma.

## Dipendenze

- Run unit tests with a dedicated Vitest config without Start transforms so actual handlers remain testable.
- `package.json` deve contenere solo pacchetti realmente pubblicati: dopo ogni modifica, rigenerare `bun.lock` (`bun install`) e `package-lock.json` (`npm install --package-lock-only`), perché l'anteprima installa con bun e il workflow MSIX su GitHub installa con npm.
- La posta in entrata inoltra il MIME grezzo in base64 e lo analizza lato server con `postal-mime`; il parser manuale del Worker resta solo come fallback per testo e compatibilità.
- L'invio usa due comandi espliciti: quello cifrato conserva la cifratura interna o il link protetto esterno, quello non cifrato richiede conferma e salva il testo in chiaro; la separazione evita di inviare inconsapevolmente contenuti leggibili.

## Dati e prestazioni

- Protect server-assigned profile identity and real attachment size with database triggers; restrict paid self-plan changes in both the admin handler and RLS, so direct data access cannot bypass the application.
- Atomically claim recipient-only spam feedback before shared learning; attribute recipient-reencrypted secure imports only to the importing mailbox, since the server cannot verify their original authorship.
- Validate secure-notice links against the thread token fingerprint and send from persisted message/thread records, so untrusted URLs and payloads cannot replace validated delivery data.
- Mail reader layouts switch by container width and keep at least 344px for a side-by-side reading pane; address rows use shrinkable grid tracks so long addresses cannot push controls outside the window.
- Conteggi e somme sulla posta si calcolano nel database (es. `mailbox_storage_bytes()`, `security invoker` così RLS resta valido), non scaricando le righe: il corpo cifrato di ogni email è pesante e al client serve solo il risultato.
- Le colonne pesanti (corpo ed envelope cifrato) si scaricano solo quando servono davvero, ad esempio all'apertura della sezione "Esporta email"; all'avvio della dashboard bastano `id, recipient_id, read_at`.

## Marchio

- Render brand marks through the shared Logo component and derive desktop/browser icons from the favicon source, so web and desktop stay visually consistent.

## Account settings

- Enforce conditional MFA with a maintained wrapper around generated auth middleware and a caller-only database predicate; restrictive RLS and exposed definer RPC checks must also require completion, so an AAL1 token cannot bypass the login screen while non-MFA accounts remain usable.

- Keep account and interface preferences on the existing authenticated /dashboard route rather than a separate dialog, so old account links and checkout returns remain valid.
- Keep incoming spam preferences and local learning tools in one SpamFilterSection with one shared filter hook; retain the existing administrator-only visibility of learning tools and map UI modes to existing server severity values without changing server cutoffs.

## Local translation
- Translate bounded prose segments individually in the browser worker and keep URLs/email addresses outside inference; validate output before displaying it to prevent corrupted links and runaway repetition.
- Translate HTML mail by replacing text-node data only and render the result through the same sanitizer and sandboxed iframe as the original; a fragment failing validation keeps its source text, so layout survives and model output never becomes markup.

## App Android
- The Capacitor Android shell loads the published site (`server.url`) instead of a static bundle, because mail features depend on server functions; `mobile/www` holds only the offline fallback. Signed AABs are built by `.github/workflows/android.yml` from GitHub secrets, never with a committed keystore.
- In Gradle build scripts, wrap DSL numeric expressions in full parentheses (`versionCode((expr).toInteger())`, never `versionCode (expr).toInteger()`): Groovy parses the spaced form as a chained call on the DSL method's null return and the AAB build dies with a NullPointerException.

- Payments run only in the web browser on mailcripty.com: Android (Capacitor) hides checkout and Electron opens /piani externally via a fixed-URL IPC, to stay compliant with store policies.

## Themes
- Light themes always show text in a dark color: the font-color palette applies only while the `dark` class is present, and accent/gold/gradient text is darkened by unlayered `html:not(.dark)` rules in `src/styles.css` — keep those overrides outside `@layer`, because unlayered CSS beats Tailwind's layered utilities.

## Blog
- Keep the English slug as the group id for every language of an article; translations live as one JSON file per language loaded on demand, with the index reading generated metadata only, so the page bundle never grows with the language count.
- Render article illustrations through typed image blocks backed by asset pointers and carry optional author attribution into the page and structured data; this preserves original media and authorship without embedding arbitrary HTML.

## Site editions
- Resolve the edition through an allowlisted request-host server function in the root route and share it through context; this keeps SSR, language defaults and account forms consistent without duplicating applications.
- Canonicalize twin public domains to one identity and expand display/sender variants without duplicating alias rows; database guards serialize public identity claims across profiles, aliases and organization members to prevent cross-domain squatting while preserving existing explicit alias routing.
- Authorize external and secure-link sender selections through one owner-scoped server helper; sharing validation prevents either send mode accepting a forged twin identity.
- Enforce the approved web checkout origin in the shared payment hook and link other editions to it while preserving native-app restrictions, because adding an edition does not authorize another payment origin.
- Keep the visitor-selected edition, language and analytics consent as device-local preferences behind shared first-run/settings components; analytics permission is read only through the consent module, and advertising stays off until it has its own purpose.
- Coordinate first-run panels through the edition provider's settled account state and authenticated route matches: automatic consent belongs only on the signed-out entry/home pages, edition selection only after sign-in, and manual cookie settings remain available without overlapping the edition panel.

## Contacts
- Reuse the address-book form for creation and editing; fetch extended contact details only when editing, so mail composition keeps its lightweight contact list and updates preserve fields and favorites.
- Sync the edition and analytics-consent preferences to the signed-in account's settings row while keeping device storage authoritative for guests; the account's edition wins and the newest consent answer wins, so a later refusal always prevails.

## Email interoperability
- Keep recipient lookup inclusive of the sender's own resolved account and aliases; directory ownership resolution, not caller inequality, determines internal encrypted delivery.
- Serve WKD as exact-address validated binary OpenPGP certificates through a single-hash public lookup, never reinterpret internal JWKs or advertise keys before PGP/MIME reception exists, because incompatible key publication makes incoming mail unreadable.
- Keep MTA-STS policies tied to each domain's actual MX records and start in testing mode; publish the discovery TXT only after HTTPS verification, because twin account identities do not imply identical mail transport infrastructure.

## Infrastruttura posta
- Keep self-hosted mail gateways under `infra/` as standalone packages outside the web app's dependencies and build; they hand raw MIME to the existing inbound API and confirm to the sender only after the API does, so encryption and recipient rules stay in one place and no mail is queued on disk.
- Inbound delivery is all-or-nothing and idempotent per mailbox: nothing is dropped silently — 503 for anything a retry can fix (lookup/MIME/key/encryption/storage failures), 413 for over-limit attachments, 507 when mailbox rules refuse, a visible notice for blocked or unreadable attachments; only a row with `inbound_completed_at` is a duplicate (content-based `inbound_dedup_key`), and every caller (Worker, MX gateway) retries on 503 and treats 404/413/507 as final.

## Attachment storage
- New encrypted attachments use versioned Hetzner references; all readers resolve legacy Cloud paths, and server uploads derive owner and actual size after authorizing the message, so S3 credentials and unverified sizes never reach clients.

## CCC monitoring
- CCC uses a managed weekly route and Cloud baseline/news with admin/MFA reads; app emails never carry news digests.

## Imported mail archive
- Keep imported MIME in an owner-only archive separate from delivered messages, with client-side chunk encryption and authenticated direct Hetzner uploads; this preserves original senders without fabricating MailCripty deliveries.
- Desktop import IPC accepts only the main app frame, a user-selected root, and bounded message ranges; skip symlinks and encrypt progress with OS safeStorage, so web content never gets arbitrary filesystem access or plaintext checkpoint files.
- Reserve import storage atomically before issuing upload URLs and include reservations in both quota counters; queued object cleanup survives account deletion and waits out issued upload URLs, so failed imports and deletion cannot silently leak untracked storage.
