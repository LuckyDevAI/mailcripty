import { detectLang, translateText, translationSteps } from './localTranslate';
import { isLocalOcrImage, OCR_MAX_PIXELS, OCR_MAX_TEXT, ocrLanguages, selectOcrImages, type OcrImage, type OcrResult } from './mail-ocr-policy';

function bounded<T>(task: Promise<T>, signal: AbortSignal, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); };
    const abort = () => { cleanup(); reject(new DOMException('OCR cancelled', 'AbortError')); };
    const timer = setTimeout(() => { cleanup(); reject(new Error('OCR timeout')); }, ms);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    task.then((value) => { cleanup(); resolve(value); }, (error: unknown) => { cleanup(); reject(error); });
  });
}

async function pixels(src: string, signal: AbortSignal): Promise<HTMLCanvasElement> {
  // Image requests only: no fetch/proxy, no cookies, no referrer. Remote URLs must
  // have passed the existing image-consent sanitizer before reaching this helper.
  const image = new Image();
  image.referrerPolicy = 'no-referrer';
  if (!isLocalOcrImage(src)) image.crossOrigin = 'anonymous';
  try {
    await bounded(new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Image unavailable or CORS blocked'));
      image.src = src;
    }), signal, 15000);
  } catch (error) { image.src = ''; throw error; }
  finally { image.onload = null; image.onerror = null; }
  const count = image.naturalWidth * image.naturalHeight;
  if (!count || count > OCR_MAX_PIXELS) { image.src = ''; throw new Error('Image too large'); }
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.drawImage(image, 0, 0);
  image.src = '';
  // Fail before handing any image to Tesseract when cross-origin access is denied.
  context.getImageData(0, 0, 1, 1);
  return canvas;
}

/** Only called after the opt-in and Traduci click. No mail content leaves the browser. */
export async function translateImageText(images: OcrImage[], source: string, target: string, signal: AbortSignal, progress: (value: number) => void): Promise<OcrResult[]> {
  const chosen = selectOcrImages(images);
  if (!chosen.length) return [];
  const { createWorker } = await import('tesseract.js');
  if (signal.aborted) throw new DOMException('OCR cancelled', 'AbortError');
  const base = new URL('/ocr/v7/', window.location.origin).href;
  let engine: Awaited<ReturnType<typeof createWorker>> | null = null;
  const terminate = () => { if (engine) void engine.terminate(); engine = null; };
  signal.addEventListener('abort', terminate, { once: true });
  const loading = createWorker(ocrLanguages(source), 1, {
    workerPath: `${base}worker.min.js`, corePath: `${base}core`, langPath: `${base}lang`,
    workerBlobURL: false, cacheMethod: 'write', gzip: true,
    logger: ({ progress: value }) => progress(Math.round(value * 100)),
    errorHandler: () => { /* Rejections are handled below, never log image content. */ },
  }, 'user_words_suffix \nuser_patterns_suffix ');
  // A late initialization after cancellation must not leave a worker alive.
  let stopped = false;
  void loading.then((worker) => { if (stopped || signal.aborted) void worker.terminate(); }, () => {});
  const results: OcrResult[] = [];
  try {
    engine = await bounded(loading, signal, 90000);
    for (const image of chosen) {
      if (signal.aborted || !engine) throw new DOMException('OCR cancelled', 'AbortError');
      let canvas: HTMLCanvasElement | null = null;
      let text = '';
      try {
        canvas = await pixels(image.src, signal);
        const result = await bounded(engine.recognize(canvas), signal, 30000);
        text = result.data.text.trim().slice(0, OCR_MAX_TEXT);
      } catch (error) {
        if (signal.aborted) throw error;
        // A stalled worker cannot accept subsequent jobs safely.
        if (error instanceof Error && error.message === 'OCR timeout') throw error;
        results.push({ name: image.name, text: '', translation: '', status: 'unavailable' });
        continue;
      } finally { if (canvas) { canvas.width = 0; canvas.height = 0; } }
      if (!text || !/\p{L}/u.test(text)) {
        results.push({ name: image.name, text: '', translation: '', status: 'empty' });
        continue;
      }
      const language = detectLang(text);
      if (language !== target && !translationSteps(language, target)) {
        results.push({ name: image.name, text, translation: '', status: 'unsupported' });
        continue;
      }
      const translation = language === target ? text : await bounded(translateText(text, language, target, progress), signal, 120000);
      results.push({ name: image.name, text, translation, status: 'ok' });
    }
    return results;
  } finally { stopped = true; terminate(); signal.removeEventListener('abort', terminate); }
}