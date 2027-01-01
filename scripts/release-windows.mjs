#!/usr/bin/env node
/**
 * Pipeline di rilascio Windows di MailCripty (un solo comando).
 *
 *   node scripts/release-windows.mjs [--version 1.0.3]
 *
 * Passi eseguiti in sequenza:
 *   1. packaging del guscio Electron con @electron/packager (win32 x64);
 *   2. firma Authenticode di MailCripty.exe via scripts/sign-windows.mjs
 *      (usa i build secret WINDOWS_CERT_P12_BASE64 / WINDOWS_CERT_PASSWORD;
 *       se mancano, il binario resta non firmato e la pipeline continua);
 *   3. copia degli script Installa/Disinstalla nello zip distribuibile;
 *   4. calcolo dello SHA-256 dello zip;
 *   5. firma Ed25519 del manifest `${version}|win32|${sha256}` se è presente
 *      il secret DESKTOP_UPDATE_PRIVATE_KEY (PKCS#8 base64), e firma
 *      post-quantistica ML-DSA-87 se è presente DESKTOP_UPDATE_PQ_PRIVATE_KEY.
 *
 * Nessun certificato o chiave privata viene mai scritto nel repository.
 * Output finale: percorso dello zip + sha256 + firma da incollare in
 * /admin/versioni (oppure da caricare direttamente da quel pannello).
 */
import { execFileSync } from "node:child_process";
import { createHash, createPrivateKey, sign } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const outDir = join(root, "electron-release");
const appDir = join(outDir, "MailCripty-win32-x64");
const distDir = join(root, "electron-dist");

const argv = process.argv.slice(2);
const versionArg = argv.indexOf("--version");
const version =
  versionArg !== -1 && argv[versionArg + 1]
    ? argv[versionArg + 1]
    : JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;

if (!/^\d+\.\d+(\.\d+)?$/.test(version)) {
  console.error(`[release-win] Versione non valida: ${version} (attesa 10.10 o 1.0.3)`);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  execFileSync(cmd, args, { cwd: root, stdio: "inherit", ...opts });
}

console.log(`[release-win] Rilascio MailCripty ${version} per Windows x64`);

// 1. Packaging ---------------------------------------------------------------
rmSync(appDir, { recursive: true, force: true });
run("npx", [
  "@electron/packager",
  ".",
  "MailCripty",
  "--platform=win32",
  "--arch=x64",
  `--app-version=${version}`,
  "--out=electron-release",
  "--overwrite",
  "--ignore=node_modules",
  "--ignore=^/src",
  "--ignore=^/public",
  "--ignore=^/dist",
  "--ignore=^/electron-release",
  "--ignore=^/electron-dist",
]);

const exePath = join(appDir, "MailCripty.exe");
if (!existsSync(exePath)) {
  console.error("[release-win] Packaging fallito: MailCripty.exe non trovato.");
  process.exit(1);
}

// 2. Firma Authenticode ------------------------------------------------------
run("node", [join("scripts", "sign-windows.mjs"), exePath]);

// 3. Script di installazione + zip -------------------------------------------
cpSync(join(root, "electron", "installer"), appDir, { recursive: true });
mkdirSync(distDir, { recursive: true });
const zipPath = join(distDir, `MailCripty-Windows-Installer-${version}.zip`);
rmSync(zipPath, { force: true });
try {
  run("zip", ["-r", "-q", zipPath, "MailCripty-win32-x64"], { cwd: outDir });
} catch {
  run("nix", ["run", "nixpkgs#zip", "--", "-r", "-q", zipPath, "MailCripty-win32-x64"], {
    cwd: outDir,
  });
}

// 4. SHA-256 ------------------------------------------------------------------
const bytes = readFileSync(zipPath);
const sha256 = createHash("sha256").update(bytes).digest("hex");

// 5. Firme del manifest -------------------------------------------------------
const payload = `${version}|win32|${sha256}`;

function signPayload(secretName, keyType, options = {}) {
  const privB64 = process.env[secretName];
  if (!privB64) {
    console.warn(`[release-win] ${secretName} assente: firma ${keyType} non calcolata.`);
    return "";
  }
  try {
    const key = createPrivateKey({
      key: Buffer.from(privB64.trim(), "base64"),
      format: "der",
      type: "pkcs8",
    });
    if (key.asymmetricKeyType !== keyType) throw new Error(`la chiave non è ${keyType}`);
    return sign(null, Buffer.from(payload), { key, ...options }).toString("base64");
  } catch (error) {
    console.error(`[release-win] Firma ${keyType} non riuscita:`, error.message);
    if (keyType !== "ed25519") console.error("  ML-DSA richiede Node.js 24 o successivo.");
    process.exitCode = 1;
    return "";
  }
}

const signature = signPayload("DESKTOP_UPDATE_PRIVATE_KEY", "ed25519");
// Il contesto deve coincidere con PQ_CONTEXT in electron/update-signatures.cjs.
const pqSignature = signPayload("DESKTOP_UPDATE_PQ_PRIVATE_KEY", "ml-dsa-87", {
  context: Buffer.from("mailcripty-desktop-update"),
});

console.log("\n[release-win] Pacchetto pronto");
console.log(`  file      : ${zipPath}`);
console.log(`  dimensione: ${(bytes.length / (1024 * 1024)).toFixed(1)} MB`);
console.log(`  sha256    : ${sha256}`);
console.log(`  firma     : ${signature || "(non calcolata)"}`);
console.log(`  firma PQ  : ${pqSignature || "(non calcolata)"}`);
console.log(`  da approvare (chiavi offline): ${payload}`);
console.log(
  "\nCarica lo zip in /admin/versioni (piattaforma Windows) e incolla le firme, poi premi «Pubblica ora».",
);
