#!/usr/bin/env bun
/**
 * Rigenera src/lib/blog/translation-index.ts con i metadati di ogni traduzione
 * presente in src/lib/blog/translations/.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const DIR = join(ROOT, "src", "lib", "blog", "translations");
const OUT = join(ROOT, "src", "lib", "blog", "translation-index.ts");

const files = (await readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
const meta = [];
for (const file of files) {
  const post = JSON.parse(await readFile(join(DIR, file), "utf8"));
  meta.push({
    slug: post.slug,
    lang: post.lang,
    alternate: post.alternate,
    author: post.author,
    title: post.title,
    description: post.description,
    date: post.date,
    dateLabel: post.dateLabel,
    readMinutes: post.readMinutes,
  });
}

const body = `import type { BlogPostMeta } from "../blog-posts";\n\n/**\n * Metadati delle traduzioni generate in src/lib/blog/translations/.\n * Rigenerato da scripts/build-blog-catalog.mjs: non modificare a mano.\n */\nexport const TRANSLATION_META: BlogPostMeta[] = ${JSON.stringify(meta, null, 2)};\n`;
await writeFile(OUT, body, "utf8");
console.log(`traduzioni indicizzate: ${meta.length}`);
