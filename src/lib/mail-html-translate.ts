// Translates only the visible text nodes of an email, leaving markup, styles, links and images untouched.
// The result is still untrusted HTML: it must go through the shared mail sanitizer before display.

const SKIPPED = 'script,style,title,noscript,textarea,code,template';

function keepsLineBreaks(node: Text): boolean {
  for (let current = node.parentElement; current; current = current.parentElement) {
    if (current.tagName === 'PRE' || /^pre/.test(current.style.whiteSpace)) return true;
  }
  return false;
}

export async function translateMailHtml(
  html: string,
  translate: (segments: string[]) => Promise<string[]>,
): Promise<string> {
  // Template parsing is inert: nothing in the source loads or runs.
  const template = document.createElement('template');
  template.innerHTML = html;
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  const slots: Array<{ node: Text; lead: string; trail: string; core: string }> = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!/\p{L}/u.test(node.data) || node.parentElement?.closest(SKIPPED)) continue;
    const lead = node.data.match(/^\s*/)?.[0] ?? '';
    const trail = node.data.match(/\s*$/)?.[0] ?? '';
    const inner = node.data.slice(lead.length, node.data.length - trail.length);
    // Outside <pre>, source line breaks are only layout whitespace and would split sentences.
    slots.push({ node, lead, trail, core: keepsLineBreaks(node) ? inner : inner.replace(/\s+/g, ' ') });
  }
  if (slots.length === 0) return html;
  const translated = await translate(slots.map((slot) => slot.core));
  if (translated.length !== slots.length) throw new Error('incomplete-local-translation');
  slots.forEach((slot, index) => {
    // Assigned as text data, so model output can never become markup.
    slot.node.data = slot.lead + (translated[index] ?? slot.core) + slot.trail;
  });
  return template.innerHTML;
}
