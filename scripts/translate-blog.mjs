#!/usr/bin/env bun
/**
 * Traduce gli articoli del blog dall'inglese alle altre lingue principali.
 * I corpi tradotti finiscono in src/lib/blog/translations/<slug>--<lingua>.json.
 *
 * Uso:
 *   bun scripts/translate-blog.mjs
 *   bun scripts/translate-blog.mjs --langs de,fr
 *   bun scripts/translate-blog.mjs --article mailcripty-security-hybrid-encryption-open-source-dual-signatures
 *   bun scripts/translate-blog.mjs --force
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { streamChatCompletion } from "@lovable.dev/ai-gateway";
import { BLOG_POSTS } from "../src/lib/blog-posts.ts";
import { BLOG_LANGUAGES } from "../src/lib/blog-languages.ts";

const MODEL = "google/gemini-3.8-flash";
const ROOT = join(import.meta.dir, "..");
const FINAL_DIR = join(ROOT, "src", "lib", "blog", "translations");
/** BLOG_OUT_DIR lets a long run write elsewhere; finished files are copied in afterwards. */
const OUT_DIR = process.env.BLOG_OUT_DIR ?? FINAL_DIR;
const failures = [];
const PARALLEL_LANGUAGES = 3;
const MAX_ATTEMPTS = 3;

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? null : args[i + 1];
};
const onlyLangs = flag("langs")?.split(",").map((s) => s.trim()).filter(Boolean) ?? null;
const onlyArticle = flag("article");
const force = args.includes("--force");

/** The English version is the source; a language already in the catalog is skipped. */
const sources = BLOG_POSTS.filter((p) => p.lang === "en" && (!onlyArticle || p.slug === onlyArticle));
// New illustrated articles keep their English source lazy-loaded alongside translations.
if (onlyArticle && sources.length === 0) {
  const source = JSON.parse(await readFile(join(FINAL_DIR, `${onlyArticle}.json`), "utf8"));
  if (source.lang !== "en" || source.slug !== onlyArticle) throw new Error("Sorgente inglese non valida");
  sources.push(source);
}
if (sources.length === 0) {
  console.error("Nessun articolo in inglese da tradurre.");
  process.exit(1);
}

const targets = BLOG_LANGUAGES.filter((l) => l.code !== "en" && (!onlyLangs || onlyLangs.includes(l.code)));

function alreadyInCatalog(sourceSlug, code) {
  return BLOG_POSTS.some((p) => p.lang === code && (p.slug === sourceSlug || p.alternate === sourceSlug));
}

function systemPrompt(language) {
  return [
    `You are a professional translator for MailCripty, an end-to-end encrypted email service made in the EU.`,
    `The user message is a flat JSON object: numbered keys, each holding one text of the same article, in reading order.`,
    `Translate every value into ${language.label} (language code ${language.code}).`,
    "Rules:",
    "- Return ONLY a JSON object with exactly the same keys. No markdown fences, no comments, no explanation.",
    "- Keep every URL, link target and placeholder unchanged.",
    "- Keep these names as they are: MailCripty, AES-256-GCM, RSA-OAEP, ML-KEM-768, FIPS 203, Argon2id, Ed25519, HKDF-SHA-256, GDPR, SMTP, TLS, Passkey, Master Password, Recovery Kit, Made in UE.",
    "- Write in a professional, clear tone with standard capitalisation. Never use ALL CAPS.",
    "- Do not add or remove information.",
  ].join("\n");
}

function stripFences(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : trimmed;
}

function validate(source, translated) {
  const output = JSON.stringify(translated);
  for (const url of new Set(JSON.stringify(source).match(/https?:\/\/[^\s"\\)]+/g) ?? [])) {
    if (!output.includes(url.replace(/[.,;:]+$/, ""))) throw new Error(`URL mancante: ${url}`);
  }
  if (typeof translated !== "object" || translated === null) throw new Error("risposta non object");
  for (const key of ["title", "description", "dateLabel"]) {
    if (key === "dateLabel" && source.dateLabel === "" && translated.dateLabel === "") continue;
    if (typeof translated[key] !== "string" || translated[key].trim() === "") throw new Error(`campo vuoto: ${key}`);
  }
  if (translated.takeaways?.length !== source.takeaways.length) throw new Error("lunghezza takeaways");
  if (translated.faq?.length !== source.faq.length) throw new Error("lunghezza faq");
  if (translated.checklist?.items?.length !== source.checklist.items.length) throw new Error("lunghezza checklist");
  if (typeof translated.checklist?.title !== "string" || !translated.checklist.title.trim()) throw new Error("checklist title");
  if (translated.sections?.length !== source.sections.length) throw new Error("lunghezza sections");
  source.sections.forEach((section, i) => {
    const target = translated.sections[i];
    if (target.blocks?.length !== section.blocks.length) throw new Error(`blocks section ${i}`);
    section.blocks.forEach((block, j) => {
      const tb = target.blocks[j];
      if (tb.type !== block.type) throw new Error(`tipo block ${i}/${j}`);
      if (block.type === "p" && (typeof tb.text !== "string" || !tb.text.trim())) throw new Error(`testo vuoto ${i}/${j}`);
      if (block.type === "ul" && tb.items?.length !== block.items.length) throw new Error(`ul ${i}/${j}`);
      if (block.type === "image" && tb.src !== block.src) throw new Error(`immagine modificata ${i}/${j}`);
      if (block.type === "articles" && tb.items?.length !== block.items.length) throw new Error(`articles ${i}/${j}`);
      if (block.type === "table") {
        if (tb.head?.length !== block.head.length) throw new Error(`tabella head ${i}/${j}`);
        if (tb.rows?.length !== block.rows.length) throw new Error(`tabella rows ${i}/${j}`);
        block.rows.forEach((row, k) => {
          if (tb.rows[k]?.length !== row.length) throw new Error(`tabella row ${i}/${j}/${k}`);
        });
      }
    });
  });
}

/** Fields that are identifiers or addresses, never prose. */
const FIXED_KEYS = new Set(["slug", "lang", "alternate", "date", "id", "type", "src", "href", "url", "to", "author"]);

/** Rebuilds the article with each prose string passed through `visit`, so its structure never depends on the model. */
function mapTexts(value, visit, key = "") {
  if (typeof value === "string") return FIXED_KEYS.has(key) || !value.trim() ? value : visit(value);
  if (Array.isArray(value)) return value.map((item) => mapTexts(item, visit, key));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapTexts(v, visit, k)]));
  }
  return value;
}

async function translateOnce(source, language) {
  const texts = {};
  let count = 0;
  mapTexts(source, (text) => {
    texts[count++] = text;
    return text;
  });
  const stream = await streamChatCompletion({
    model: MODEL,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt(language) },
      { role: "user", content: JSON.stringify(texts) },
    ],
  });
  let text = "";
  for await (const event of stream) {
    if ("choices" in event) {
      const delta = event.choices?.[0]?.delta?.content;
      if (delta) text += delta;
    }
  }
  const values = JSON.parse(stripFences(text));
  let index = 0;
  const parsed = mapTexts(source, () => {
    const value = values[index++];
    if (typeof value !== "string" || !value.trim()) throw new Error(`testo mancante: ${index - 1}`);
    return value;
  });
  validate(source, parsed);
  return parsed;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function translateWithRetry(source, language) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await translateOnce(source, language);
    } catch (error) {
      lastError = error;
      console.warn(`  tentativi ${attempt}/${MAX_ATTEMPTS} fallito (${language.code} / ${source.slug}): ${error.message}`);
      if (attempt < MAX_ATTEMPTS) await sleep(2000 * attempt);
    }
  }
  throw lastError;
}

async function runLanguage(language) {
  for (const source of sources) {
    const slug = `${source.slug}--${language.code}`;
    const file = join(OUT_DIR, `${slug}.json`);
    const exists = (path) => access(path).then(() => true, () => false);
    if (!force && ((await exists(file)) || (await exists(join(FINAL_DIR, `${slug}.json`))))) {
      console.log(`  già presente: ${slug}`);
      continue;
    }
    if (!force && alreadyInCatalog(source.slug, language.code)) {
      console.log(`  già nel catalogo: ${slug}`);
      continue;
    }
    let translated;
    try {
      translated = await translateWithRetry(source, language);
    } catch (error) {
      failures.push(`${slug}: ${error.message}`);
      continue;
    }
    const final = {
      ...translated,
      slug,
      lang: language.code,
      alternate: source.slug,
      author: source.author ?? "Luke Algers",
      date: source.date,
      readMinutes: source.readMinutes,
      sections: translated.sections.map((section, i) => ({ ...section, id: source.sections[i].id })),
    };
    await mkdir(OUT_DIR, { recursive: true });
    await writeFile(file, `${JSON.stringify(final, null, 2)}\n`, "utf8");
    console.log(`  scritto: ${slug}`);
  }
}

console.log(`Articoli in inglese: ${sources.length}. Lingue da generare: ${targets.length}.`);
const queue = [...targets];
const workers = Array.from({ length: Math.min(PARALLEL_LANGUAGES, queue.length) }, async () => {
  while (queue.length > 0) {
    const language = queue.shift();
    if (!language) break;
    console.log(`\n=== ${language.label} (${language.code}) ===`);
    await runLanguage(language);
  }
});
await Promise.all(workers);
if (failures.length > 0) {
  console.error(`\nTraduzioni non riuscite: ${failures.length}\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("\nTraduzioni completate.");
