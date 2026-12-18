// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { sanitizeMailHtml, mailHtmlDocument } from '../src/lib/mail-html';
import { normalizeImageSender, senderImagesAllowed } from '../src/lib/mail-image-policy';

const html = '<h1>Fattura</h1><table><tr><td style="color:red;padding:12px;background-image:url(https://tracker.example/css)">34,95 €</td></tr></table><img src="https://images.example/invoice.png" alt="Fattura"><a href="https://billing.example/invoice">Apri fattura</a>';

describe('privacy delle immagini email', () => {
  it('blocca tutte le immagini esterne inizialmente ma conserva il contenuto', () => {
    const result = sanitizeMailHtml(html);
    expect(result.imageCount).toBe(1);
    expect(result.html).not.toContain('src=');
    expect(result.html).toContain('34,95 €');
    expect(result.html).not.toContain('tracker.example');
  });
  it('scarica immagini HTTP(S) solo quando autorizzate, senza referrer', () => {
    const result = sanitizeMailHtml(html, true);
    expect(result.html).toContain('src="https://images.example/invoice.png"');
    expect(result.html).toContain('referrerpolicy="no-referrer"');
  });
  it('salva la fiducia sul mittente preciso, senza autorizzare gli altri del dominio', () => {
    expect(normalizeImageSender('Apple <Billing@apple.example>')).toBe('billing@apple.example');
    expect(senderImagesAllowed('Apple <Billing@apple.example>', ['billing@apple.example'])).toBe(true);
    expect(senderImagesAllowed('other@apple.example', ['billing@apple.example'])).toBe(false);
    expect(senderImagesAllowed('billing@apple.example', [])).toBe(false);
  });
});

describe('HTML email isolato', () => {
  it('preserva integralmente il token del link protetto quando prepara la lettura HTML', () => {
    const link = 'https://mailcripty.com/s/prova-token?edition=eu#codice-separato';
    const result = sanitizeMailHtml(`<a href="${link}">Apri il messaggio protetto</a>`);
    const container = document.createElement('template');
    container.innerHTML = result.html;
    const destination = container.content.querySelector('a')?.getAttribute('href');
    expect(destination).toBe(link);
    expect(new URL(destination ?? 'https://invalid.example').hash).toBe('#codice-separato');
  });
  it('rimuove script, eventi, moduli, CSS remoto e URL pericolosi', () => {
    const result = sanitizeMailHtml('<script>alert(1)</script><style>@import "https://evil.example/a.css";</style><form action="https://evil.example"><input></form><iframe src="https://evil.example"></iframe><img src="javascript:alert(1)" onerror="alert(2)"><a href="javascript:alert(3)" ping="https://evil.example">link</a><div style="position:fixed;background:url(https://evil.example)">Testo</div>', true);
    expect(result.html).not.toMatch(/script|onerror|iframe|form|input|javascript|evil\.example|position:fixed/i);
    expect(result.html).toContain('Testo');
  });
  it('rimuove ogni risorsa alternativa anche con immagini consentite', () => {
    const result = sanitizeMailHtml('<img srcset="https://evil.example/a.png 2x" src="data:image/svg+xml,evil" data-mail-image="https://evil.example/fake"><div background="https://evil.example/b.png" style="font-family:url(https://evil.example/font);color:var(--secret)"></div><svg><image href="https://evil.example/s.svg"/></svg>', true);
    expect(result.html).not.toContain('evil.example');
    expect(result.html).not.toContain('srcset');
    expect(result.html).not.toContain('var(');
  });
  it('usa CSP senza risorse in modalità bloccata e conserva link sicuri', () => {
    const result = mailHtmlDocument(html, false);
    expect(result.document).toContain("img-src 'none'");
    expect(result.document).toContain("script-src 'none'");
    expect(result.document).toContain('href="https://billing.example/invoice"');
    expect(result.document).toContain('rel="noopener noreferrer nofollow"');
  });
});
describe('impaginazione email HTML', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  it('mostra le immagini incorporate cid: dagli allegati, anche con immagini esterne bloccate', () => {
    const result = sanitizeMailHtml('<img src="cid:image001.png@01DA">', false, { 'image001.png@01da': png });
    expect(result.html).toContain(`src="${png}"`);
  });
  it('ignora cid senza allegato e data URL non raster', () => {
    expect(sanitizeMailHtml('<img src="cid:x@y">').html).not.toContain('src=');
    expect(sanitizeMailHtml('<img src="cid:a">', true, { a: 'data:image/svg+xml;base64,PHN2Zz4=' }).html).not.toContain('src=');
  });
  it('scurisce i testi grigio chiaro su fondo bianco', () => {
    const result = sanitizeMailHtml('<p style="color:#bbbbbb">Avvertenza</p><p style="color:#bbbbbb;background-color:#000">Scuro</p>');
    expect(result.html).toMatch(/color: ?rgb\(85, 85, 85\)/);
    expect(result.html).toMatch(/color: ?rgb\(187, 187, 187\)/);
  });
  it('usa le stesse regole di impaginazione nel documento visibile e nella misurazione', () => {
    const result = mailHtmlDocument('<img style="width:600px;height:300px"><table width="700"><tr><td>Testo lungo</td></tr></table>');
    expect(result.document).toContain(`<style>${result.css}</style>`);
    expect(result.css).toContain('img{max-width:100%!important;height:auto!important}');
    expect(result.css).toContain('table[width],table[style*="width"]{width:100%!important}');
    expect(result.css).toContain('html,body{overflow-x:hidden}');
    expect(result.css).toContain('td,th{word-break:break-word}');
  });
});

describe('preferenze per mittente', () => {
  it('un mittente nuovo non scarica immagini e si apre in HTML', async () => {
    const { senderMailFormat } = await import('../src/lib/mail-image-policy');
    expect(senderImagesAllowed('new@shop.example', [])).toBe(false);
    expect(senderMailFormat('new@shop.example', [])).toBe('html');
  });
  it('la scelta salvata vale solo per quel mittente esatto', async () => {
    const { senderMailFormat } = await import('../src/lib/mail-image-policy');
    expect(senderImagesAllowed('News <News@Shop.example>', ['news@shop.example'])).toBe(true);
    expect(senderMailFormat('News <News@Shop.example>', ['news@shop.example'])).toBe('text');
    expect(senderMailFormat('other@shop.example', ['news@shop.example'])).toBe('html');
  });
});
