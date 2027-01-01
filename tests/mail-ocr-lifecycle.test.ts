import { describe, it, expect, vi } from 'vitest';
import { translateImageText } from '../src/lib/mail-ocr';

const createWorker = vi.hoisted(() => vi.fn());
vi.mock('tesseract.js', () => ({ createWorker }));

describe('Avvio facoltativo OCR', () => {
  it('non avvia il motore se non ci sono immagini consentite', async () => {
    const result = await translateImageText([], 'en', 'it', new AbortController().signal, () => {});
    expect(result).toEqual([]);
    expect(createWorker).not.toHaveBeenCalled();
  });
  it('non avvia il motore se lo switch è stato spento prima della lettura', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(translateImageText([{ name: 'foto', src: 'data:image/png;base64,YWJj' }], 'en', 'it', controller.signal, () => {})).rejects.toMatchObject({ name: 'AbortError' });
    expect(createWorker).not.toHaveBeenCalled();
  });
});