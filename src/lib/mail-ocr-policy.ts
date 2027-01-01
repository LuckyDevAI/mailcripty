// Shared, browser-independent limits; OCR never receives active image formats.
export const OCR_MAX_IMAGES = 10;
export const OCR_MAX_BYTES = 3 * 1024 * 1024;
export const OCR_MAX_PIXELS = 8_000_000;
export const OCR_MAX_TEXT = 6000;
export type OcrImage = { name: string; src: string };
export type OcrResult = { name: string; text: string; translation: string; status: 'ok' | 'empty' | 'unavailable' | 'unsupported' };

export function isOcrAttachment(mime: string, bytes: number): boolean {
  return /^image\/(png|jpeg|gif|webp)$/i.test(mime) && bytes > 0 && bytes <= OCR_MAX_BYTES;
}

export function isLocalOcrImage(src: string): boolean {
  return /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(src) && src.length <= OCR_MAX_BYTES * 1.4;
}

export function selectOcrImages(images: OcrImage[]): OcrImage[] {
  const seen = new Set<string>();
  return images.filter(({ src }) => {
    if (seen.has(src)) return false;
    seen.add(src);
    return isLocalOcrImage(src) || /^https:\/\//i.test(src);
  }).slice(0, OCR_MAX_IMAGES);
}

export function ocrLanguages(source: string): string[] {
  const extra: Record<string, string> = { it: 'ita', de: 'deu', fr: 'fra', es: 'spa', pt: 'por', ru: 'rus', zh: 'chi_sim' };
  // Latin images often contain Italian even when the surrounding message is English.
  return ['eng', extra[source] ?? 'ita'];
}