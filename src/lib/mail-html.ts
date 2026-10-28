import createDOMPurify from 'dompurify';
import { safeMailWebUrl } from '@/lib/mail-image-policy';
import { splitLinks, unwrapRedirectLink } from '@/lib/mail-links';

// Browser-only execution, safe to import during SSR; no DOM access at module scope.
const TAGS = ['a', 'abbr', 'b', 'blockquote', 'br', 'caption', 'center', 'code', 'col', 'colgroup', 'dd', 'del', 'div', 'dl', 'dt', 'em', 'font', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'li', 'ol', 'p', 'pre', 's', 'small', 'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'th', 'thead', 'tfoot', 'tr', 'u', 'ul'];
const ATTRS = ['alt', 'align', 'bgcolor', 'border', 'cellpadding', 'cellspacing', 'color', 'colspan', 'dir', 'height', 'href', 'lang', 'rowspan', 'style', 'title', 'valign', 'width'];
const CSS_PROPERTIES = new Set([
  'color', 'background-color', 'font-family', 'font-size', 'font-style', 'font-weight', 'line-height',
  'text-align', 'text-decoration', 'vertical-align', 'white-space', 'word-break', 'overflow-wrap',
  'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height', 'display',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color',
  'border-style', 'border-width', 'border-radius', 'border-collapse', 'border-spacing', 'table-layout',
]);

function safeInlineCss(value: string): string {
  const style = document.createElement('span').style;
  style.cssText = value;
  const declarations: string[] = [];
  for (let index = 0; index < style.length; index += 1) {
    const property = style.item(index);
    const content = style.getPropertyValue(property);
    if (!CSS_PROPERTIES.has(property) || /url|image|expression|var\s*\(|attr\s*\(|[\\@<>]/i.test(content)) continue;
    declarations.push(`${property}:${content}`);
  }
  return declarations.join(';');
}

/** Never returns active content, remote CSS, forms or automatic navigation. */
export function sanitizeMailHtml(html: string, allowImages = false): { html: string; imageCount: number } {
  const purifier = createDOMPurify(window);
  const imageUrls = new WeakMap<Node, string>();
  purifier.addHook('uponSanitizeAttribute', (node, attribute) => {
    if (attribute.attrName === 'src' && node.nodeName === 'IMG') {
      const url = safeMailWebUrl(attribute.attrValue);
      if (url) imageUrls.set(node, url);
      attribute.keepAttr = false;
    }
    if (attribute.attrName === 'href') {
      const url = safeMailWebUrl(unwrapRedirectLink(attribute.attrValue));
      if (url) attribute.attrValue = url;
      else attribute.keepAttr = false;
    }
    if (attribute.attrName === 'style') attribute.attrValue = safeInlineCss(attribute.attrValue);
    if (['bgcolor', 'color'].includes(attribute.attrName)) {
      const style = document.createElement('span').style;
      style.color = attribute.attrValue;
      if (!style.color || /[\\@<>]|url|var\s*\(/i.test(attribute.attrValue)) attribute.keepAttr = false;
    }
  });
  // Template parsing is inert: even input images/iframes cannot issue requests.
  const input = document.createElement('template');
  input.innerHTML = html;
  const fragment = purifier.sanitize(input.content, {
    ALLOWED_TAGS: TAGS,
    ALLOWED_ATTR: ATTRS,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'math', 'video', 'audio', 'source', 'link', 'meta', 'base'],
    RETURN_DOM_FRAGMENT: true,
  });
  let imageCount = 0;
  for (const image of fragment.querySelectorAll('img')) {
    const url = imageUrls.get(image);
    if (url && safeMailWebUrl(url)) {
      imageCount += 1;
      if (allowImages) {
        image.setAttribute('src', url);
        image.setAttribute('referrerpolicy', 'no-referrer');
        image.setAttribute('loading', 'lazy');
      } else {
        image.setAttribute('alt', image.getAttribute('alt') || '▧');
      }
    }
  }
  // Rende cliccabili gli indirizzi scritti come testo semplice.
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement?.closest('a') && /https?:\/\/|\w\.\w/.test(node.data)) textNodes.push(node);
  }
  for (const node of textNodes) {
    const segments = splitLinks(node.data);
    if (!segments.some((segment) => segment.href)) continue;
    const replacement = document.createDocumentFragment();
    for (const segment of segments) {
      const url = segment.href ? safeMailWebUrl(segment.href) : null;
      if (!url) {
        replacement.append(segment.text);
        continue;
      }
      const anchor = document.createElement('a');
      anchor.setAttribute('href', url);
      anchor.textContent = segment.text;
      replacement.append(anchor);
    }
    node.replaceWith(replacement);
  }
  for (const anchor of fragment.querySelectorAll('a')) {
    if (!anchor.hasAttribute('href')) continue;
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer nofollow');
    anchor.setAttribute('referrerpolicy', 'no-referrer');
  }
  const container = document.createElement('template');
  container.content.append(fragment);
  return { html: container.innerHTML, imageCount };
}

/** Defence in depth: the iframe also has no scripts, forms or same-origin access. */
export function mailHtmlDocument(html: string, allowImages: boolean): { document: string; imageCount: number } {
  const sanitized = sanitizeMailHtml(html, allowImages);
  const tokens = getComputedStyle(document.documentElement);
  const background = tokens.getPropertyValue('--mail-document-background').trim();
  const foreground = tokens.getPropertyValue('--mail-document-foreground').trim();
  const csp = `default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src ${allowImages ? 'https: http:' : "'none'"}; font-src 'none'; connect-src 'none'; media-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`;
  return {
    document: `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:light}body{margin:0;padding:16px;background:${background};color:${foreground};font:14px Arial,Helvetica,sans-serif;overflow-wrap:anywhere;letter-spacing:0}img{max-width:100%;height:auto}table{max-width:100%}pre{white-space:pre-wrap}a{text-decoration:underline}*{box-sizing:border-box}</style></head><body>${sanitized.html}</body></html>`,
    imageCount: sanitized.imageCount,
  };
}