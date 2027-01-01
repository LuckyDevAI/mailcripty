#!/usr/bin/env node
/**
 * Genera electron/vendor/ml-dsa.cjs: il verificatore ML-DSA-87 dentro l'app desktop.
 * Serve un file unico perché il pacchetto Electron non contiene node_modules e la
 * crittografia di Electron (BoringSSL) non garantisce ML-DSA.
 * Uso: bun run desktop:ml-dsa, da rifare quando cambia @noble/post-quantum.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const out = resolve(root, "electron/vendor/ml-dsa.cjs");
const entry = resolve(root, "electron/vendor/.entry.mjs");
const { version } = JSON.parse(readFileSync(resolve(root, "node_modules/@noble/post-quantum/package.json"), "utf8"));

writeFileSync(entry, 'export { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";\n');
try {
  execFileSync("bun", ["build", entry, "--target=node", "--format=cjs", `--outfile=${out}`], { cwd: root, stdio: "inherit" });
} finally {
  rmSync(entry, { force: true });
}
writeFileSync(out, `// Generato da scripts/build-electron-ml-dsa.mjs: non modificare. @noble/post-quantum ${version} (MIT)\n${readFileSync(out, "utf8")}`);
