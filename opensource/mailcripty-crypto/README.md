# MAILCRIPTY — modulo crittografico del client

Questo repository contiene **il codice reale** che cifra e decifra i messaggi nel
browser di [MAILCRIPTY](https://mailcripty.com). Non è una versione dimostrativa:
è lo stesso file eseguito in produzione.

## Cosa fa

- Genera la coppia di chiavi **RSA-OAEP 2048 (SHA-256)** sul dispositivo.
- Cifra ogni messaggio con **AES-256-GCM** e protegge la chiave di sessione con la
  chiave pubblica di ciascun destinatario (cifratura ibrida).
- Protegge la chiave privata con **PBKDF2-HMAC-SHA-256, 250.000 iterazioni** e salt
  casuale a 128 bit, derivata dalla Master Password.
- Cifra gli allegati con la stessa logica.

Il server riceve solo testo cifrato e buste delle chiavi: nessuna chiave privata e
nessun contenuto in chiaro lascia mai il dispositivo.

## Verifica indipendente

Il file pubblicato qui deve coincidere byte per byte con quello servito dal sito:

```sh
curl -s https://mailcripty.com/api/public/crypto-source -o produzione.ts
shasum -a 256 produzione.ts crypto.ts
```

Se i due hash coincidono, il codice in esecuzione è esattamente questo.

Pagina di riferimento: https://mailcripty.com/codice
Whitepaper e threat model: https://mailcripty.com/trasparenza

## Segnalazioni

Vulnerabilità e revisioni: info@mailcripty.com (rispondiamo con priorità).

## Licenza

MIT — vedi [LICENSE](./LICENSE).
