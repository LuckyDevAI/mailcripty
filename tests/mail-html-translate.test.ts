// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { translateMailHtml } from '../src/lib/mail-html-translate';
import { translateSegmentsWith } from '../src/lib/translation-text';
import { sanitizeMailHtml } from '../src/lib/mail-html';

const upper = (segments: string[]) => translateSegmentsWith(segments, async (input) => input.toUpperCase());

describe('traduzione delle email in formato HTML', () => {
  it('traduce solo i testi visibili e conserva tabelle, stili, link e immagini', async () => {
    const html = '<table style="width:100%;background-color:#0a0"><tr><td style="padding:12px"><h1>Welcome back</h1><p>Your <b>invoice</b> is ready.</p><a href="https://billing.example/pay?id=1" style="color:#fff">Pay now</a><img src="https://images.example/logo.png" alt="Logo"></td></tr></table>';
    const result = await translateMailHtml(html, upper);
    expect(result).toContain('<h1>WELCOME BACK</h1>');
    expect(result).toContain('<p>YOUR <b>INVOICE</b> IS READY.</p>');
    expect(result).toContain('<a href="https://billing.example/pay?id=1" style="color:#fff">PAY NOW</a>');
    expect(result).toContain('<table style="width:100%;background-color:#0a0">');
    expect(result).toContain('<img src="https://images.example/logo.png" alt="Logo">');
  });

  it('non manda al modello link, indirizzi, fogli di stile e script', async () => {
    const seen: string[] = [];
    const html = '<style>.promo{color:red}</style><p>Write to help@example.com or open https://example.com/start today</p><script>var hello = 1</script>';
    const result = await translateMailHtml(html, (segments) =>
      translateSegmentsWith(segments, async (input) => { seen.push(input); return input.toUpperCase(); }));
    expect(seen.join(' ')).not.toMatch(/example\.com|promo|hello/);
    expect(result).toContain('help@example.com');
    expect(result).toContain('https://example.com/start');
    expect(result).toContain('.promo{color:red}');
    expect(result).toContain('WRITE TO');
  });

  it('unisce gli a capo di impaginazione e conserva gli spazi ai bordi', async () => {
    const seen: string[] = [];
    const result = await translateMailHtml('<p>  Hello\n      dear customer </p>', async (segments) => { seen.push(...segments); return segments.map((s) => s.toUpperCase()); });
    expect(seen).toEqual(['Hello dear customer']);
    expect(result).toBe('<p>  HELLO DEAR CUSTOMER </p>');
  });

  it('tratta la risposta del modello come testo, mai come codice', async () => {
    const result = await translateMailHtml('<p>Hello</p>', async () => ['<img src=x onerror=alert(1)><script>alert(1)</script>']);
    expect(result).not.toContain('<script');
    expect(result).not.toContain('<img');
    const check = document.createElement('template');
    check.innerHTML = sanitizeMailHtml(result).html;
    expect(check.content.querySelector('img,script')).toBeNull();
    expect(check.content.textContent).toContain('<script>alert(1)</script>');
  });

  it('lascia in lingua originale il solo frammento con traduzione non valida', async () => {
    const out = await translateSegmentsWith(['Hello there', 'Thanks a lot'], async (input) =>
      input === 'Hello there' ? 'Ciao' + '!'.repeat(50) : 'Grazie mille');
    expect(out).toEqual(['Hello there', 'Grazie mille']);
  });

  it('segnala il fallimento quando nessun frammento è traducibile', async () => {
    await expect(translateSegmentsWith(['Hello there'], async () => '')).rejects.toThrow('invalid-local-translation');
  });
});
