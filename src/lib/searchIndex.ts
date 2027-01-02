/**
 * Indice di ricerca locale cifrato (IndexedDB).
 * Ogni messaggio decifrato viene salvato sul dispositivo cifrato con una chiave AES-256-GCM
 * casuale; quella chiave è a sua volta protetta con la chiave pubblica RSA dell'utente,
 * quindi si apre solo dopo lo sblocco con la Master Password. Nulla va al server.
 */
import { SEARCH_INDEX_MAX_ENTRIES, SEARCH_INDEX_BODY_CHARS, searchIndexEligible } from "./search-index-policy";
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
    const req = indexedDB.open(`mailcripty-search-${userId}`, 2);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains("meta")) req.result.createObjectStore("meta");
      const entries = req.result.objectStoreNames.contains("entries") ? req.transaction!.objectStore("entries") : req.result.createObjectStore("entries");
      if (!entries.indexNames.contains("date")) entries.createIndex("date", "date");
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
  put: (id: string, text: IndexedText, date: string) => Promise<void>;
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
      const rows = await new Promise<{ id: IDBValidKey; iv: string; data: string; date: string }[]>((resolve, reject) => {
        const values: { id: IDBValidKey; iv: string; data: string; date: string }[] = [];
        const transaction = db.transaction("entries", "readwrite");
        const request = transaction.objectStore("entries").openCursor();
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) return;
          const value = cursor.value as { iv: string; data: string; date?: string };
          if (!value.date || !searchIndexEligible(value.date) || values.length >= SEARCH_INDEX_MAX_ENTRIES) cursor.delete();
          else values.push({ id: cursor.key, iv: value.iv, data: value.data, date: value.date });
          cursor.continue();
        };
        transaction.oncomplete = () => resolve(values);
        transaction.onerror = () => reject(transaction.error);
      });
      const dec = new TextDecoder();
      for (let i = 0; i < rows.length; i++) {
        try {
          const v = rows[i]!;
          const plain = await subtle.decrypt({ name: "AES-GCM", iv: unb64(v.iv) }, key, unb64(v.data));
          out[String(v.id)] = JSON.parse(dec.decode(plain)) as IndexedText;
        } catch {
          /* voce corrotta: ignorata */
        }
      }
      return out;
    },
    async put(id, text, date) {
      if (!searchIndexEligible(date)) return;
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const data = await subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(JSON.stringify({ subject: text.subject.slice(0, 2000), body: text.body.slice(0, SEARCH_INDEX_BODY_CHARS) })),
      );
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction("entries", "readwrite");
        const store = transaction.objectStore("entries");
        store.put({ iv: b64(iv), data: b64(data), date }, id);
        const count = store.count();
        count.onsuccess = () => {
          let excess = count.result - SEARCH_INDEX_MAX_ENTRIES;
          if (excess <= 0) return;
          const oldest = store.index("date").openCursor();
          oldest.onsuccess = () => {
            const cursor = oldest.result;
            if (!cursor || excess <= 0) return;
            cursor.delete(); excess--; cursor.continue();
          };
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    },
  };
}
