// Traduttore locale: i modelli girano dentro il browser / app desktop.
// Nessun testo lascia mai il dispositivo.

export type TranslateLang = "it" | "en" | "es" | "fr" | "de" | "pt" | "ru" | "zh";

/** Coppie con modello dedicato leggero (ONNX quantizzato, ~35-45 MB). */
const PAIRS: Record<string, string> = {
  "en>it": "Xenova/opus-mt-en-it",
  "it>en": "Xenova/opus-mt-it-en",
  "fr>it": "Xenova/opus-mt-fr-it",
  "es>it": "Xenova/opus-mt-es-it",
  "de>it": "Xenova/opus-mt-de-it",
  "fr>en": "Xenova/opus-mt-fr-en",
  "es>en": "Xenova/opus-mt-es-en",
  "de>en": "Xenova/opus-mt-de-en",
  "it>es": "Xenova/opus-mt-it-es",
  "it>fr": "Xenova/opus-mt-it-fr",
  "it>de": "Xenova/opus-mt-it-de",
  "en>es": "Xenova/opus-mt-en-es",
  "en>fr": "Xenova/opus-mt-en-fr",
  "en>de": "Xenova/opus-mt-en-de",
  "en>pt": "Xenova/opus-mt-tc-big-en-pt",
  "en>ru": "Xenova/opus-mt-en-ru",
  "ru>en": "Xenova/opus-mt-ru-en",
  "pt>en": "Xenova/opus-mt-pt-en",
  "zh>en": "Xenova/opus-mt-zh-en",
  "en>zh": "Xenova/opus-mt-en-zh",
};

export function modelFor(source: string, target: string): string | null {
  return PAIRS[`${source}>${target}`] ?? null;
}

const MARKERS: Record<string, RegExp[]> = {
  en: [/\b(the|and|you|your|with|this|that|for|from|have|are|we|our|is)\b/gi],
  it: [/\b(che|per|non|con|della|sono|questo|tuo|come|anche|più|una)\b/gi],
  es: [/\b(que|para|con|los|las|una|por|como|pero|este|más|tu)\b/gi],
  fr: [/\b(que|pour|avec|les|des|une|vous|dans|est|plus|nous)\b/gi],
  de: [/\b(und|der|die|das|nicht|mit|sie|ist|für|auf|ein|wir)\b/gi],
  pt: [/\b(que|para|com|uma|você|não|mais|como|seu|isso)\b/gi],
  ru: [/[\u0400-\u04FF]{3,}/g],
  zh: [/[\u4E00-\u9FFF]/g],
};

/** Riconosce la lingua del testo con un conteggio di parole tipiche. */
export function detectLang(text: string): TranslateLang {
  const sample = text.slice(0, 4000);
  let best: TranslateLang = "en";
  let bestScore = 0;
  for (const [lang, res] of Object.entries(MARKERS)) {
    let score = 0;
    for (const re of res) score += (sample.match(re) ?? []).length;
    if (lang === "zh" || lang === "ru") score *= 0.6;
    if (score > bestScore) {
      bestScore = score;
      best = lang as TranslateLang;
    }
  }
  return best;
}

type Translator = (input: string[]) => Promise<Array<{ translation_text: string }>>;

const cache = new Map<string, Promise<Translator>>();

async function loadModel(
  model: string,
  onProgress?: (percent: number) => void,
): Promise<Translator> {
  const cached = cache.get(model);
  if (cached) return cached;

  const promise = (async () => {
    const { pipeline } = await import("@huggingface/transformers");
    const pipe = await pipeline("translation", model, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (info: { status?: string; progress?: number }) => {
        if (info?.status === "progress" && typeof info.progress === "number") {
          onProgress?.(Math.round(info.progress));
        }
      },
    });
    return (async (input: string[]) =>
      (await pipe(input, { max_new_tokens: 512 })) as Array<{
        translation_text: string;
      }>) as Translator;
  })();

  cache.set(model, promise);
  promise.catch(() => cache.delete(model));
  return promise;
}

/** True se il modello è già scaricato in questa sessione. */
export function isModelReady(model: string): boolean {
  return cache.has(model);
}

const URL_TOKEN = /(https?:\/\/\S+|\S+@\S+\.\S+)/g;

/** Traduce il testo mantenendo paragrafi, link e indirizzi email intatti. */
export async function translateText(
  text: string,
  source: string,
  target: string,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const model = modelFor(source, target);
  if (!model) throw new Error("unsupported-pair");

  const translator = await loadModel(model, onProgress);

  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const kept: string[] = [];
  const indexes: number[] = [];
  const payload: string[] = [];

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    // Righe vuote, link puri e indirizzi restano identici.
    if (!trimmed || /^(https?:\/\/\S+|\S+@\S+\.\S+|[-=_*~]{2,})$/.test(trimmed)) return;
    indexes.push(i);
    payload.push(trimmed.replace(URL_TOKEN, " ⟦LINK⟧ "));
    kept.push(trimmed);
  });

  if (payload.length === 0) return text;

  const out = [...lines];
  const BATCH = 8;
  for (let i = 0; i < payload.length; i += BATCH) {
    const slice = payload.slice(i, i + BATCH);
    const result = await translator(slice);
    result.forEach((r, j) => {
      const lineIndex = indexes[i + j]!;
      const original = kept[i + j]!;
      const tokens = original.match(URL_TOKEN) ?? [];
      let translated = r.translation_text ?? original;
      for (const token of tokens) translated = translated.replace(/⟦LINK⟧/, token);
      out[lineIndex] = translated.replace(/\s*⟦LINK⟧\s*/g, " ").trim();
    });
  }

  return out.join("\n");
}
