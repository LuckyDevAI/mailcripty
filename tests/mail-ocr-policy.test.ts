import { describe, it, expect } from 'vitest';
import { isLocalOcrImage, isOcrAttachment, OCR_MAX_BYTES, ocrLanguages, selectOcrImages } from '../src/lib/mail-ocr-policy';

describe('OCR locale delle immagini', () => {
  it('accetta soltanto allegati raster entro il limite, mai SVG/HTML', () => {
    expect(isOcrAttachment('image/png', OCR_MAX_BYTES)).toBe(true);
    expect(isOcrAttachment('image/jpeg', OCR_MAX_BYTES + 1)).toBe(false);
    expect(isOcrAttachment('image/svg+xml', 200)).toBe(false);
    expect(isOcrAttachment('text/html', 200)).toBe(false);
  });
  it('non accetta codice o data URL attivi', () => {
    expect(isLocalOcrImage('data:image/png;base64,YWJj')).toBe(true);
    expect(isLocalOcrImage('data:image/svg+xml;base64,YWJj')).toBe(false);
    expect(selectOcrImages([{ name: 'attivo', src: 'javascript:alert(1)' }])).toEqual([]);
  });
  it('mantiene ordine, elimina duplicati e limita a dieci immagini', () => {
    const images = Array.from({ length: 12 }, (_, i) => ({ name: String(i), src: `https://example.com/${i}.png` }));
    expect(selectOcrImages([images[0]!, ...images]).map((i) => i.name)).toEqual(['0','1','2','3','4','5','6','7','8','9']);
  });
  it('usa modelli inglese e italiano per i messaggi inglesi, aggiunge la lingua del testo per gli altri', () => {
    expect(ocrLanguages('en')).toEqual(['eng', 'ita']);
    expect(ocrLanguages('it')).toEqual(['eng', 'ita']);
    expect(ocrLanguages('de')).toEqual(['eng', 'deu']);
  });
});