/**
 * Indice di ricerca locale cifrato (IndexedDB).
 * Ogni messaggio decifrato viene salvato sul dispositivo cifrato con una chiave AES-256-GCM
 * casuale; quella chiave è a sua volta protetta con la chiave pubblica RSA dell'utente,
 * quindi si apre solo dopo lo sblocco con la Master Password. Nulla va al server.
 */
import { importPublicKey } from "@/lib/crypto";

export type IndexedText = { subject: string; body: string };

const b64 = (u: ArrayBuffer | Uint8Array) => {
  const bytes = u instanceof Uint8Array ? u : new Uint8Array(u);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]!);
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function openDb(userId: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(`mailcripty-search-${userId}`, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("meta");
      req.result.createObjectStore("entries");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(db: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(store, mode).objectStore(store));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export type SearchIndex = {
  load: () => Promise<Record<string, IndexedText>>;
  put: (id: string, text: IndexedText) => Promise<void>;
};

export async function openSearchIndex(
  userId: string,
  publicKeyJwk: string,
  privateKey: CryptoKey,
): Promise<SearchIndex> {
  const subtle = window.crypto.subtle;
  const db = await openDb(userId);
  const wrapped = await tx<string | undefined>(db, "meta", "readonly", (s) => s.get("key"));
  let aesKey: CryptoKey | null = null;
  if (wrapped) {
    try {
      const raw = await subtle.decrypt({ name: "RSA-OAEP" }, privateKey, unb64(wrapped));
      aesKey = await subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
    } catch {
      // chiave di un'altra coppia RSA: ricrea l'indice
      await tx(db, "entries", "readwrite", (s) => s.clear());
    }
  }
  if (!aesKey) {
    const raw = window.crypto.getRandomValues(new Uint8Array(32));
    const pub = await importPublicKey(publicKeyJwk);
    const w = await subtle.encrypt({ name: "RSA-OAEP" }, pub, raw);
    await tx(db, "meta", "readwrite", (s) => s.put(b64(w), "key"));
    aesKey = await subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  const key = aesKey;

  return {
    async load() {
      const out: Record<string, IndexedText> = {};
      const [keys, vals] = await Promise.all([
        tx<IDBValidKey[]>(db, "entries", "readonly", (s) => s.getAllKeys()),
        tx<{ iv: string; data: string }[]>(db, "entries", "readonly", (s) => s.getAll()),
      ]);
      const dec = new TextDecoder();
      for (let i = 0; i < keys.length; i++) {
        try {
          const v = vals[i]!;
          const plain = await subtle.decrypt({ name: "AES-GCM", iv: unb64(v.iv) }, key, unb64(v.data));
          out[String(keys[i])] = JSON.parse(dec.decode(plain)) as IndexedText;
        } catch {
          /* voce corrotta: ignorata */
        }
      }
      return out;
    },
    async put(id, text) {
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const data = await subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(JSON.stringify(text)),
      );
      await tx(db, "entries", "readwrite", (s) => s.put({ iv: b64(iv), data: b64(data) }, id));
    },
  };
}
