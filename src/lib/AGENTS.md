# Lib

## Datacenter preference
- Require fresh local decryption of the account's encrypted private key before Global consent; discard the key and reset verification on cancellation, so this preference never unlocks the mailbox or claims to move data.

## Shared aliases
- Share an alias by assigning its owner row to approved managers; inbound delivery and sent replies are stored as one per-member copy encrypted with each member's key, so sharing never exposes another user's private key.
- Internal mail to a shared alias is encrypted once with a per-alias key; senders get only that public key, the server fans out the copies, and peer attachment rows belong to the recipient, so membership never reaches senders.
- The owner's browser generates a new alias key whenever members or their keys change and wraps it per member; old keys are never deleted, and readers go through `withSharedKeys`, so past mail stays readable without the server ever holding a private key.

## Admin actions
- Route privileged admin user changes through admin-users server functions that verify the admin role and write admin_audit_log, so every change is traceable.

## Encrypted chat
- Chat text is browser-encrypted (one AES key wrapped for both parties); peers resolve only via start_chat RPC so Chat ID contacts never see emails.

## Interface languages
- Keep one language catalog (`src/lib/languages.ts`: codes, native labels, flags, groups, RTL, EUR-Lex code) and derive picker, browser detection and legal links from it, so adding a language is one entry plus its text file.
- Languages beyond the built-in dictionaries live as one lazy-loaded bundle per language under `src/lib/i18n/<region>/`, registered in the region file; each i18n module reads them through `getLocale` with English fallback, so the initial download does not grow with the number of languages. Calendar, guide and section texts of every language except Italian and English live in one lazy JSON per language under `src/lib/i18n/ui/`, read through `ui-copy.ts`. Retired languages stay in `archive/lingue-70`, outside the app build, so they can be restored without retranslating.
- Switch the active language only after its bundle has loaded, and set the document direction from the catalog, so screens never flash English or the wrong direction.

## Scheduled jobs
- Scheduled HTTP callbacks authenticate only through the generated `authenticateCronRequest` helper and managed schedules, never a bearer written in migrations or app secrets, so the credential can rotate without code changes.
- Time rules of the mail job live in `mail-cron-rules.ts` and must cover the gap until the next run (night pause included), because the job no longer runs every minute.
- Mail job timing follows Italian local time through paired winter/summer managed schedules toggled by the daily SQL job `mailcripty-ora-legale`; add or renumber a seasonal schedule only together with that job's id list, and keep every scheduled job inside the 09:10–23:50 Europe/Rome window so the database can sleep at night.

## Public support
- Guest support verifies Turnstile fail-closed, binds signed sessions to the caller, rate-limits atomically in Cloud and accepts only signed assistant history; no mailbox data enters the prompt.
- Support notices load one locale JSON on demand; replies follow the question language and never expose support emails or ask for credentials.

## Server-assigned identity and shared signals
- Profile email/address/creation date and attachment size/path/owner have database guards; only a message's recipient may change its spam fields, so senders cannot override recipient filtering.
- Claim spam feedback learning atomically through the server-only RPC before shared updates, and keep a unique recipient/message/verdict index, so simultaneous actions and retraining cannot count it twice.
- Recipient-reencrypted secure-link imports are one-time and attributed to the importing mailbox, with the source address only as external metadata, because the server cannot verify the original authorship.
- Block paid self-plan assignments in both adminSetPlan and restrictive database policies; service-managed purchases remain allowed.
- Bind secure-notice links to the stored token fingerprint and canonical domain, and deliver external notifications from persisted records, because caller-provided URLs and mutable payloads must not bypass the validated send flow.

- Every AI call on mail text goes through `spamAiAllowed`, which requires the consent of every reader and fails closed; settings saves send only changed fields, so a stale section cannot restore a withdrawn consent.

## User-written mail
- Mail written by a user (external messages, autoreplies, secure-link notices) goes out only through `sendUserMail`, which applies the "via MailCripty" identity and logs the sending account; plain `sendTemplateEmail` is for service notifications, so user mail can never pose as an official one.
- Bounce and complaint events are attributed to the sending account in `recordDeliveryReport`; the pause rule lives in `external-abuse-rules.ts` and stops only external sending, never recipients, reception or internal encrypted mail.

## Master Password protection
- Vault blobs carry their KDF version and parameters, validated in the client and bound as AAD; unlock sites pass the stored blob whole and re-wrap through `rewrapPrivateKey`/`changeVaultPassword`, because the unlocked private key is non-extractable.
- Old-format blobs migrate only through `unlockVaultKey`, which verifies the new blob and replaces only the one it just opened, so a concurrent password change is never overwritten.
- Message envelopes are written as v2 or v3 with the recipient `keyId` bound as AAD; every writer stores it (`key_id`/`sender_key_id`) and every reader rebuilds the envelope through `messageEnvelope`, because a v2 envelope without its keyId is unreadable while rows without one stay three-field.

## Browser security policy
- Build the CSP per request host in `src/lib/security-headers.ts`: public sites allow only the exact backend, payments, Turnstile and the pinned translation engine, while editor origins stay on previews only; serve fonts and flags from the app and keep `img-src https:` because the consent-gated mail iframe inherits it.

## Suspension, revocation and attachment types
- Every owner-writable table and private bucket gets a restrictive `require_active_account` policy, because sessions issued before a suspension stay valid and ownership checks alone let them through; signed-in RPCs that bypass RLS repeat the check and server functions use `requireActiveAccount`.
- Unassigning a shared alias records a revocation that hides, never deletes, mail and attachments received through it, so removed managers lose access and reassignment restores it.
- Attachment type rules live in `attachment-policy.ts` for both directions and are mirrored by a database trigger; content is checked in the browser before encryption, because the server only receives ciphertext.
- Desktop packages are handed out only through the download route that rechecks publication, so a withdrawn release stops at once.

## Shared message rows
- An internal message is one row for both parties: base state columns belong to the recipient, `sender_*` to the sender, always accessed through `mail-state.ts` and enforced by triggers; a client delete only hides the caller's copy until both have deleted, so nobody can remove the other's mail.
- Deleting an account detaches delivered internal mail through the `auth.users` trigger (attachments pass to the recipient, `sender_id` becomes null), because the foreign keys alone would cascade into the recipient's copy.

## Translation models
- Pin every translation model to a full commit hash and use only stable engine releases; pairs without a published direct model go through English, so an upstream change or removal never reaches users silently.
- Client-side Zod schemas import `zod-config` first, because Zod's `new Function` probe otherwise floods the CSP reports with false violations.

## Unlock proof and approvals
- Plaintext mail reads and chat inserts require a per-session proof of unlock (`vault-proof.ts`: a random challenge encrypted with the account's public key), enforced by restrictive policies; every new unlock site calls `proveVaultUnlock`, because a browser-only gate protects nothing against direct data access.
- `vault_enforcement` switches the proof on at the first successful unlock from a public host, because preview and published app share one database and the older published client cannot answer the challenge; locked screens use `my_mail_counts`/`mailbox_storage_bytes`, never message rows.
- Shared spam data learns only from `spam_feedback` rows approved by an administrator, and company addresses activate only with platform approval (triggers on members and aliases), because either one decides other people's mail.

## Warrant canary
- Keep the signing public key and statements in `src/data/warrant-canary.json` and signed renewals in an insert-only table read through `readCanary`; the server rebuilds the payload and verifies the offline Ed25519 signature, so neither a job nor a stolen admin session can renew the declaration.

## Hybrid keys (ML-KEM)
- All content-key wrapping goes through `hybrid-kem.ts` (`v3.` prefix inside the existing wrapped-key columns; the ML-KEM public key is the `mlkem768` member of the public JWK, its seed sits inside the vault JWK), so every writer and reader upgrades without new columns.
- The ML-KEM seed is added only through `upgradeToHybrid`, which rewrites public key, vault and recovery copy together; a database trigger rejects vault copies without the matching `pq` mark, because an old copy would make v3 mail unreadable for ever.
- Hybrid keys are created only on public hosts (`hybrid-rollout.ts`), because preview shares accounts with an older published client.
- The files in `opensource/mailcripty-crypto` are generated by `bun run opensource:crypto` and use relative imports only; a test compares them with the app's files.

## Desktop updates
- Update keys live only in `electron/update-keys.json` with separate `release` and `approval` roles, read by app, feed and admin panel; one valid signature per configured role is required, so one stolen key cannot publish.
- Post-quantum update signatures (`releasePq`, `approvalPq`) are ML-DSA-87 added to Ed25519, never replacing it, chosen over LMS/XMSS because it needs no signing-state tracking; the desktop shell verifies through the generated `electron/vendor/ml-dsa.cjs`, because its package has no node_modules.
