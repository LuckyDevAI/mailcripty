/**
 * Allinea automaticamente la versione dell'app desktop in tutti i punti:
 *   - package.json  -> usata da Electron (app.getVersion(), titolo finestra)
 *   - src/lib/desktop-checksums.ts -> DESKTOP_VERSION mostrata sul sito e nel manifest
 *
 * Uso:
 *   node scripts/bump-version.mjs 1.0.3   # versione esplicita
 *   node scripts/bump-version.mjs patch   # 1.0.2 -> 1.0.3
 *   node scripts/bump-version.mjs minor   # 1.0.2 -> 1.1.0
 *   node scripts/bump-version.mjs major   # 1.0.2 -> 2.0.0
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgPath = join(root, "package.json");
const checksumsPath = join(root, "src/lib/desktop-checksums.ts");

const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
const arg = process.argv[2] || "patch";

function next(current, kind) {
  const [maj, min, pat] = current.split(".").map((n) => parseInt(n, 10) || 0);
  if (kind === "major") return `${maj + 1}.0.0`;
  if (kind === "minor") return `${maj}.${min + 1}.0`;
  return `${maj}.${min}.${pat + 1}`;
}

const version = /^\d+\.\d+\.\d+$/.test(arg) ? arg : next(pkg.version, arg);
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`[bump] Versione non valida: ${arg}`);
  process.exit(1);
}

pkg.version = version;
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

const checksums = readFileSync(checksumsPath, "utf8");
const pattern = /export const DESKTOP_VERSION = "[^"]+";/;
if (!pattern.test(checksums)) {
  console.error("[bump] DESKTOP_VERSION non trovata in src/lib/desktop-checksums.ts");
  process.exit(1);
}
const updated = checksums.replace(pattern, `export const DESKTOP_VERSION = "${version}";`);
writeFileSync(checksumsPath, updated);

console.log(`[bump] Versione allineata a ${version} (package.json + desktop-checksums.ts).`);
console.log("[bump] Ricorda di aggiornare gli SHA-256 e le firme dopo il packaging.");
