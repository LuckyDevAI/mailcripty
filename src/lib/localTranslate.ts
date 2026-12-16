// Traduttore locale: i modelli girano dentro il browser / app desktop.
// Nessun testo lascia mai il dispositivo.
import { splitTranslationText, restoreTranslatedPart, translateSegmentsWith } from "./translation-text";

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

let worker: Worker | null = null;
let seq = 0;
const ready = new Set<string>();

function getWorker(): Worker {
  if (import.meta.env.SSR) throw new Error("Traduzione disponibile solo nel browser");
  if (!worker) {
    worker = new Worker(new URL("./translate.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

let downloadListener: (() => void) | null = null;
/** Chiamata solo quando il modello va davvero scaricato da internet. */
export function onModelDownload(fn: (() => void) | null) {
  downloadListener = fn;
}

function runBatch(model: string, batch: string[], onProgress?: (p: number) => void): Promise<string[]> {
  const w = getWorker();
  const id = ++seq;
  let downloading = false;
  return new Promise((resolve, reject) => {
    const handler = (e: MessageEvent) => {
      const d = e.data;
      if (d?.id !== id) return;
      if (d.type === "downloading") {
        if (!downloading) downloadListener?.();
        downloading = true;
        return;
      }
      if (d.type === "progress") return downloading ? onProgress?.(d.progress) : undefined;
      w.removeEventListener("message", handler);
      if (d.type === "done") {
        ready.add(model);
        resolve(d.result);
      } else reject(new Error(d.error));
    };
    w.addEventListener("message", handler);
    w.postMessage({ id, model, batch });
  });
}

async function loadModel(model: string, onProgress?: (percent: number) => void): Promise<Translator> {
  return async (input: string[]) =>
    (await runBatch(model, input, onProgress)).map((t) => ({ translation_text: t }));
}

/** True se il modello è già scaricato in questa sessione. */
export function isModelReady(model: string): boolean {
  return ready.has(model);
}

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
  const parts = lines.map(splitTranslationText);
  const destinations: Array<{ line: number; part: number }> = [];
  const payload: string[] = [];
  parts.forEach((line, lineIndex) => {
    line.forEach((part, partIndex) => {
      if (!part.translate) return;
      destinations.push({ line: lineIndex, part: partIndex });
      payload.push(part.text.trim());
    });
  });

  if (payload.length === 0) return text;

  const BATCH = 1;
  for (let i = 0; i < payload.length; i += BATCH) {
    const slice = payload.slice(i, i + BATCH);
    const result = await translator(slice);
    if (result.length !== slice.length) throw new Error("incomplete-local-translation");
    for (let j = 0; j < result.length; j++) {
      const destination = destinations[i + j];
      const translated = result[j];
      if (!destination || !translated) throw new Error("incomplete-local-translation");
      const part = parts[destination.line]?.[destination.part];
      if (!part) throw new Error("incomplete-local-translation");
      part.text = restoreTranslatedPart(part.text, translated.translation_text);
    }
  }

  return parts.map((line) => line.map((part) => part.text).join("")).join("\n");
}

/** Traduce frammenti indipendenti (nodi di testo HTML); un frammento non valido resta in lingua originale. */
export async function translateSegments(
  segments: string[],
  source: string,
  target: string,
  onProgress?: (percent: number) => void,
): Promise<string[]> {
  const model = modelFor(source, target);
  if (!model) throw new Error("unsupported-pair");
  const translator = await loadModel(model, onProgress);
  return translateSegmentsWith(segments, async (input) => {
    const result = await translator([input]);
    const first = result[0];
    if (!first) throw new Error("incomplete-local-translation");
    return first.translation_text;
  });
}
