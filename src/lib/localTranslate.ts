// Traduttore locale: i modelli girano dentro il browser / app desktop.
// Nessun testo lascia mai il dispositivo.
import { isUsableTranslation, splitTranslationText, restoreTranslatedPart, translateSegmentsWith } from "./translation-text";

export type TranslateLang = "it" | "en" | "es" | "fr" | "de" | "pt" | "ru" | "zh";

export type TranslationStep = { model: string; revision: string; prefix?: string };

const opus = (name: string, revision: string, prefix?: string): TranslationStep => ({
  model: `Xenova/opus-mt-${name}`,
  revision,
  ...(prefix ? { prefix } : {}),
});

/**
 * Coppie con modello dedicato leggero (ONNX quantizzato, ~35-110 MB).
 * Ogni modello è fissato al commit esatto: una modifica a monte non arriva mai
 * ai nostri utenti senza un aggiornamento di questo elenco.
 */
const DIRECT: Record<string, TranslationStep> = {
  "de>en": opus("de-en", "399dfd68706739fffd503f876093e455ae268a06"),
  "en>de": opus("en-de", "1ca130c44c4c5441ef16d48aae521a424ab644f7"),
  "en>es": opus("en-es", "4b002a4c7edd54a7ced58877258b87f7efd3f892"),
  "en>fr": opus("en-fr", "28726206f80896b90035bd99cccd5cc1e151f916"),
  "en>it": opus("en-it", "075406e3c8c2c30634d4a1bd8f00c21d9e162011"),
  "en>ru": opus("en-ru", "e050376e960175e8ddc5cff85025dc8436cddd68"),
  "en>zh": opus("en-zh", "046f55aec303cdee3e0318604406d4df20f1e8ea"),
  "es>en": opus("es-en", "eadfd7c658a9d8929ac3b8e996b68a68e2c7d480"),
  "es>it": opus("es-it", "596c67cda7cb919f0d67221f3a31bd7df79f19d0"),
  "fr>en": opus("fr-en", "6b166a182780e118c997879d0ad5be4b53671644"),
  "it>en": opus("it-en", "fd0b89b9c052adc1f2f64152f555aa17353728be"),
  "it>es": opus("it-es", "0eba27fe6da2208231ea5e7047b0f62241ffc2bb"),
  "it>fr": opus("it-fr", "7843e3b7137d19face19cb32e27256888d26fe84"),
  "ru>en": opus("ru-en", "afe8c6c738ec81b6d033fd8f44f9678a639a7c67"),
  "zh>en": opus("zh-en", "39d480d52a9ea3065a1f117adfe4dbc55de10e6f"),
  // Il portoghese ha solo modelli multilingua; in uscita la lingua si indica nel testo.
  "pt>en": opus("ROMANCE-en", "f60feaabe8bb435a5871e7702b25f53a01e770f8"),
  "en>pt": opus("en-ROMANCE", "9d2ba69ac80c8e8453c3d9a1e2323a0e7b8ca3cd", ">>pt<< "),
};

/** Coppie senza un modello diretto pubblicato: si passa dall'inglese. */
const VIA_ENGLISH = new Set(["fr>it", "de>it", "it>de"]);

export function translationSteps(source: string, target: string): TranslationStep[] | null {
  const pair = `${source}>${target}`;
  const direct = DIRECT[pair];
  if (direct) return [direct];
  if (!VIA_ENGLISH.has(pair)) return null;
  const first = DIRECT[`${source}>en`];
  const second = DIRECT[`en>${target}`];
  return first && second ? [first, second] : null;
}

/** Coppie offerte nell'app. */
export const TRANSLATION_PAIRS = [...Object.keys(DIRECT), ...VIA_ENGLISH];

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

function runBatch(step: TranslationStep, batch: string[], onProgress?: (p: number) => void): Promise<string[]> {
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
      if (d.type === "done") resolve(d.result);
      else reject(new Error(d.error));
    };
    w.addEventListener("message", handler);
    w.postMessage({ id, ...step, batch });
  });
}

function createTranslator(steps: TranslationStep[], onProgress?: (percent: number) => void): Translator {
  return async (input: string[]) => {
    let texts = input;
    for (const [index, step] of steps.entries()) {
      const previous = texts;
      const output = await runBatch(step, previous, onProgress);
      const last = index === steps.length - 1;
      // Un passaggio intermedio non valido diventa vuoto: il controllo finale lo scarta.
      texts = last ? output : output.map((text, i) => (isUsableTranslation(previous[i] ?? "", text) ? text : ""));
      if (!last && texts.some((text) => !text)) return input.map(() => ({ translation_text: "" }));
    }
    return texts.map((text) => ({ translation_text: text }));
  };
}

/** Traduce il testo mantenendo paragrafi, link e indirizzi email intatti. */
export async function translateText(
  text: string,
  source: string,
  target: string,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const steps = translationSteps(source, target);
  if (!steps) throw new Error("unsupported-pair");

  const translator = createTranslator(steps, onProgress);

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
  const steps = translationSteps(source, target);
  if (!steps) throw new Error("unsupported-pair");
  const translator = createTranslator(steps, onProgress);
  return translateSegmentsWith(segments, async (input) => {
    const result = await translator([input]);
    const first = result[0];
    if (!first) throw new Error("incomplete-local-translation");
    return first.translation_text;
  });
}
