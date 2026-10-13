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

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("indexeddb-unavailable"));
  });
}

type CachedFile = { data: ArrayBuffer; type: string; length: string };

async function idbGet(key: string): Promise<CachedFile | undefined> {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result as CachedFile | undefined);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

async function idbPut(key: string, value: CachedFile): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Cache compatibile con l'API Cache della libreria, ma salvata su IndexedDB. */
const persistentCache = {
  async match(request: string): Promise<Response | undefined> {
    try {
      const file = await idbGet(request);
      if (!file) return undefined;
      const headers = new Headers({ "content-type": file.type || "application/octet-stream" });
      if (file.length) headers.set("content-length", file.length);
      return new Response(file.data, { headers });
    } catch {
      return undefined;
    }
  },
  async put(request: string, response: Response): Promise<void> {
    try {
      const data = await response.arrayBuffer();
      await idbPut(request, {
        data,
        type: response.headers.get("content-type") ?? "",
        length: response.headers.get("content-length") ?? "",
      });
    } catch (err) {
      console.warn("[traduttore] salvataggio modello in cache non riuscito:", err);
    }
  },
};

env.useCustomCache = true;
env.customCache = persistentCache;

type Pipe = (input: string[], opts: Record<string, unknown>) => Promise<Array<{ translation_text: string }>>;
const pipes = new Map<string, Promise<Pipe>>();

function load(model: string, id: number): Promise<Pipe> {
  let p = pipes.get(model);
  if (!p) {
    p = pipeline("translation", model, {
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

self.onmessage = async (e: MessageEvent<{ id: number; model: string; batch: string[] }>) => {
  const { id, model, batch } = e.data;
  try {
    const pipe = await load(model, id);
    const longest = Math.max(...batch.map((text) => text.length));
    const out = await pipe(batch, {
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
