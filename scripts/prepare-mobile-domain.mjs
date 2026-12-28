import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const platform = process.argv[2];
if (platform !== "ios" && platform !== "android") {
  console.error("Uso: node scripts/prepare-mobile-domain.mjs ios|android");
  process.exit(1);
}

const origin = platform === "ios" ? "https://mailcripty.app" : "https://mailcripty.com";
const sourceDir = "mobile/www";
const targetDir = `mobile/www-${platform}`;

rmSync(targetDir, { recursive: true, force: true });
cpSync(sourceDir, targetDir, { recursive: true });

for (const name of readdirSync(targetDir)) {
  if (!name.endsWith(".html")) continue;
  const file = join(targetDir, name);
  const html = readFileSync(file, "utf8");
  writeFileSync(file, html.replaceAll("https://mailcripty.com", origin));
}

console.log(`${platform}: ${origin} · ${targetDir}`);
