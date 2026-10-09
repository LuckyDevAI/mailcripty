/// <reference lib="webworker" />
// Il modello gira in un thread separato: la schermata resta sempre reattiva.
import { pipeline, env } from "@huggingface/transformers";

env.allowLocalModels = false;
env.useBrowserCache = true;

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
