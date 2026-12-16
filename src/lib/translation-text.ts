// Links and addresses never enter the model: restore them verbatim, not via placeholders.
const PROTECTED = /https?:\/\/[^\s<>]+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export type TranslationPart = { text: string; translate: boolean };

export function splitTranslationText(text: string): TranslationPart[] {
  const parts: TranslationPart[] = [];
  const addText = (value: string) => {
    // Bound model inputs without losing whitespace or paragraph boundaries.
    for (const piece of value.split(/(\s+)/)) {
      if (!piece) continue;
      const previous = parts.at(-1);
      if (previous?.translate && previous.text.length + piece.length <= 320) {
        previous.text += piece;
      } else {
        parts.push({ text: piece, translate: /\p{L}/u.test(piece) });
      }
    }
  };
  let cursor = 0;
  for (const match of text.matchAll(PROTECTED)) {
    addText(text.slice(cursor, match.index));
    const token = match[0];
    const protectedText = token.replace(/[.,;:!?\)\]]+$/, "");
    parts.push({ text: protectedText, translate: false });
    addText(token.slice(protectedText.length));
    cursor = match.index + token.length;
  }
  addText(text.slice(cursor));
  return parts;
}

export function isUsableTranslation(source: string, output: string): boolean {
  if (!output.trim() || /LINK|⟦|⟧/.test(output)) return false;
  if (output.length > Math.max(100, source.length * 3)) return false;
  if (/(.)\1{7,}/u.test(output)) return false;
  if (/(\b\p{L}+(?:\s+\p{L}+){0,3}\s+)\1{3,}/iu.test(output)) return false;
  return true;
}

export function restoreTranslatedPart(source: string, output: string): string {
  if (!isUsableTranslation(source, output)) throw new Error("invalid-local-translation");
  const leading = source.match(/^\s*/)?.[0] ?? "";
  const trailing = source.match(/\s*$/)?.[0] ?? "";
  return leading + output.trim() + trailing;
}
/**
 * Translates independent fragments (e.g. HTML text nodes) one bounded part at a time.
 * A part whose output fails validation keeps its source text instead of failing the whole mail.
 */
export async function translateSegmentsWith(
  segments: string[],
  translateOne: (input: string) => Promise<string>,
): Promise<string[]> {
  const cache = new Map<string, string | null>();
  let attempted = 0;
  let done = 0;
  const output: string[] = [];
  for (const segment of segments) {
    const lines: string[] = [];
    for (const line of segment.replace(/\r\n?/g, "\n").split("\n")) {
      let result = "";
      for (const part of splitTranslationText(line)) {
        if (!part.translate) {
          result += part.text;
          continue;
        }
        attempted += 1;
        const key = part.text.trim();
        let value = cache.get(key);
        if (value === undefined) {
          const candidate = await translateOne(key);
          value = isUsableTranslation(key, candidate) ? candidate.trim() : null;
          cache.set(key, value);
        }
        if (value === null) {
          result += part.text;
          continue;
        }
        done += 1;
        result += (part.text.match(/^\s*/)?.[0] ?? "") + value + (part.text.match(/\s*$/)?.[0] ?? "");
      }
      lines.push(result);
    }
    output.push(lines.join("\n"));
  }
  if (attempted > 0 && done === 0) throw new Error("invalid-local-translation");
  return output;
}
