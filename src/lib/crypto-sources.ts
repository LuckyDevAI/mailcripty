import crypto from "@/lib/crypto.ts?raw";
import hybridKem from "@/lib/hybrid-kem.ts?raw";
import chatCrypto from "@/lib/chat-crypto.ts?raw";
import kdfWorker from "@/lib/kdf.worker.ts?raw";

/** Sorgenti pubblici della cifratura, letti dagli stessi file usati dall'app. */
export const CRYPTO_SOURCES: { file: string; title: string; source: string }[] = [
  { file: "crypto.ts", title: "Messaggi, allegati e chiavi", source: crypto },
  { file: "hybrid-kem.ts", title: "Protezione ibrida RSA-OAEP + ML-KEM-768", source: hybridKem },
  { file: "chat-crypto.ts", title: "Chat", source: chatCrypto },
  { file: "kdf.worker.ts", title: "Argon2id per la Master Password", source: kdfWorker },
];
