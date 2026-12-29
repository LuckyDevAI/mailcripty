/// <reference lib="webworker" />
// Il modello gira in un thread separato: la schermata resta sempre reattiva.
import { pipeline, env } from "@huggingface/transformers";

env.allowLocalModels = false;
env.useBrowserCache = false;

// Cache persistente su IndexedDB: il modello si scarica una volta sola e
// sopravvive alla chiusura del browser, agli aggiornamenti del sito e ai
// riavvii (la Cache API predefinita veniva spesso svuotata o disabilitata).
const DB_NAME = "mailcripty-translate";
const STORE = "models";

// Una sola connessione condivisa: aprire/chiudere a ogni file in parallelo
// faceva fallire letture e scritture, e il modello veniva riscaricato.
let dbPromise: Promise<IDBDatabase> | null = null;
function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => (dbPromise = null);
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => reject(req.error ?? new Error("indexeddb-unavailable"));
    });
    dbPromise.catch(() => (dbPromise = null));
  }
  return dbPromise;
}

type CachedFile = { data: ArrayBuffer; type: string; length: string };

async function idbGet(key: string): Promise<CachedFile | undefined> {
  const db = await openDb();
  return await new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as CachedFile | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(key: string, value: CachedFile): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

// Secondo livello: Cache API del browser, usata se IndexedDB non risponde.
async function webCache(): Promise<Cache | null> {
  try {
    return typeof caches !== "undefined" ? await caches.open("mailcripty-translate") : null;
  } catch {
    return null;
  }
}

// I modelli salvati prima di fissare le versioni non vengono più letti: si libera lo spazio.
async function removeUnpinnedModels(): Promise<void> {
  const unpinned = (key: string) => key.includes("/resolve/main/");
  try {
    const db = await openDb();
    const store = db.transaction(STORE, "readwrite").objectStore(STORE);
    const req = store.getAllKeys();
    req.onsuccess = () => {
      for (const key of req.result) if (unpinned(String(key))) store.delete(key);
    };
  } catch {
    /* pulizia facoltativa */
  }
  try {
    const cache = await webCache();
    for (const request of (await cache?.keys()) ?? []) if (unpinned(request.url)) await cache?.delete(request);
  } catch {
    /* pulizia facoltativa */
  }
}
void removeUnpinnedModels();

let currentId = 0;
const baseFetch = fetch.bind(self);
env.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  // Arriva qui solo se il file NON è sul dispositivo: è un vero download.
  self.postMessage({ id: currentId, type: "downloading" });
  return baseFetch(input, init);
}) as typeof fetch;

/** Cache compatibile con l'API Cache della libreria, ma salvata su IndexedDB. */
const persistentCache = {
  async match(request: string): Promise<Response | undefined> {
    try {
      const file = await idbGet(request);
      if (file) {
        const headers = new Headers({ "content-type": file.type || "application/octet-stream" });
        if (file.length) headers.set("content-length", file.length);
        return new Response(file.data, { headers });
      }
    } catch {
      /* passa alla Cache API */
    }
    try {
      return (await (await webCache())?.match(request)) ?? undefined;
    } catch {
      return undefined;
    }
  },
  async put(request: string, response: Response): Promise<void> {
    const data = await response.arrayBuffer();
    const type = response.headers.get("content-type") ?? "";
    const length = response.headers.get("content-length") ?? String(data.byteLength);
    try {
      await idbPut(request, { data, type, length });
    } catch (err) {
      console.warn("[traduttore] salvataggio IndexedDB non riuscito:", err);
    }
    try {
      await (await webCache())?.put(
        request,
        new Response(data.slice(0), { headers: { "content-type": type, "content-length": length } }),
      );
    } catch {
      /* ignora */
    }
  },
};

env.useCustomCache = true;
env.customCache = persistentCache;

type Pipe = (input: string[], opts: Record<string, unknown>) => Promise<Array<{ translation_text: string }>>;
const pipes = new Map<string, Promise<Pipe>>();

function load(model: string, revision: string, id: number): Promise<Pipe> {
  let p = pipes.get(model);
  if (!p) {
    p = pipeline("translation", model, {
      revision,
      dtype: "q8",
      device: "wasm",
      progress_callback: (info: { status?: string; progress?: number }) => {
        if (info?.status === "progress" && typeof info.progress === "number") {
          self.postMessage({ id, type: "progress", progress: Math.round(info.progress) });
        }
      },
    }) as unknown as Promise<Pipe>;
    pipes.set(model, p);
    p.catch(() => pipes.delete(model));
  }
  return p;
}

self.onmessage = async (e: MessageEvent<{ id: number; model: string; revision: string; prefix?: string; batch: string[] }>) => {
  const { id, model, revision, prefix = "", batch } = e.data;
  currentId = id;
  try {
    const pipe = await load(model, revision, id);
    const longest = Math.max(...batch.map((text) => text.length));
    const out = await pipe(batch.map((text) => prefix + text), {
      max_new_tokens: Math.min(256, Math.max(32, Math.ceil(longest * 0.8))),
      do_sample: false,
      repetition_penalty: 1.15,
      no_repeat_ngram_size: 3,
    });
    self.postMessage({ id, type: "done", result: out.map((r) => r.translation_text ?? "") });
  } catch (err) {
    self.postMessage({ id, type: "error", error: String((err as Error)?.message ?? err) });
  }
};
