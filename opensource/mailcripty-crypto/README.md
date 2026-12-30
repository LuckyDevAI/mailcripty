# MAILCRIPTY — modulo crittografico del client

Questo repository contiene **il codice reale** che cifra e decifra messaggi, allegati e chat
nel browser di [MAILCRIPTY](https://mailcripty.com): gli stessi file usati dall'app, non una
versione dimostrativa.

| File | Contenuto |
| --- | --- |
| `crypto.ts` | messaggi, allegati, chiavi, Kit di ripristino |
| `hybrid-kem.ts` | protezione ibrida delle chiavi, RSA-OAEP + ML-KEM-768 |
| `chat-crypto.ts` | messaggi della chat |
| `kdf.worker.ts` | Argon2id fuori dal thread della pagina |

## Cosa fa

- Genera sul dispositivo una coppia **RSA-OAEP 2048 (SHA-256)** e una **ML-KEM-768 (FIPS 203)**
  con semi casuali indipendenti.
- Cifra ogni contenuto con **AES-256-GCM** e una chiave casuale nuova.
- Protegge quella chiave con **entrambi** gli algoritmi (busta `v3`): la chiave di avvolgimento
  nasce con HKDF-SHA-256 dai due segreti ed è legata alla chiave ML-KEM del destinatario e ai testi
  cifrati. Serve superare sia RSA sia ML-KEM per aprirla.
- Lega al testo del messaggio l'impronta della chiave RSA del destinatario (`keyId`).
- Protegge la chiave privata con **Argon2id (64 MiB, 3 passate)** e salt casuale a 128 bit,
  derivata dalla Master Password. I blob PBKDF2 precedenti restano leggibili e vengono convertiti.

Il server riceve solo testo cifrato e buste delle chiavi: nessuna chiave privata in chiaro e
nessun contenuto di questi messaggi lascia il dispositivo.

## Limiti dichiarati

- La busta `v3` si usa quando il destinatario ha la chiave ibrida, creata al primo sblocco dopo
  l'aggiornamento. Fino ad allora resta la busta `v2`, solo RSA-OAEP. I messaggi già salvati non
  vengono ricifrati.
- Le chiavi pubbliche sono distribuite dal server: per escludere una sostituzione, confrontate
  l'impronta, che copre anche ML-KEM.
- La chiave RSA di sessione non è esportabile dal browser; quella ML-KEM vive nella memoria della
  pagina perché Web Crypto non la offre ancora ovunque.
- ML-KEM è fornito da [`@noble/post-quantum`](https://github.com/paulmillr/noble-post-quantum).
  Questo modulo non ha ancora ricevuto un audit indipendente.
- Le firme non sono post-quantistiche: qui ML-KEM protegge la riservatezza.

## Verifica indipendente

I file pubblicati qui devono coincidere byte per byte con quelli serviti dal sito:

```sh
for f in crypto.ts hybrid-kem.ts chat-crypto.ts kdf.worker.ts; do
  curl -s "https://mailcripty.com/api/public/crypto-source?file=$f" | shasum -a 256
done
cat SHA256SUMS
```

Il confronto riguarda i sorgenti: il browser esegue la versione compilata e compressa di questi file.

Pagina di riferimento: https://mailcripty.com/codice
Whitepaper e threat model: https://mailcripty.com/trasparenza

## Segnalazioni

Vulnerabilità e revisioni: security@mailcripty.com

## Licenza

MIT — vedi [LICENSE](./LICENSE).
