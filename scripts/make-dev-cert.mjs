#!/usr/bin/env node
/**
 * Genera un certificato self-signed di SVILUPPO per firmare i binari Windows.
 *
 *   node scripts/make-dev-cert.mjs [--out /tmp/mailcripty-dev-cert]
 *
 * ATTENZIONE: un certificato self-signed NON elimina l'avviso "editore
 * sconosciuto" di Windows/SmartScreen. Serve esclusivamente a:
 *   - validare end-to-end la pipeline di firma (scripts/sign-windows.mjs);
 *   - produrre binari con una firma verificabile per test interni.
 * Per eliminare l'avviso serve un certificato OV/EV di una CA riconosciuta,
 * oppure la distribuzione via Microsoft Store (MSIX firmato da Microsoft).
 *
 * Il certificato viene scritto SOLO fuori dal repository (default: cartella
 * temporanea di sistema) e non deve mai essere committato.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const argv = process.argv.slice(2);
const outIdx = argv.indexOf("--out");
const outDir =
  outIdx !== -1 && argv[outIdx + 1] ? argv[outIdx + 1] : mkdtempSync(join(tmpdir(), "mc-devcert-"));

mkdirSync(outDir, { recursive: true });

const keyPath = join(outDir, "dev-codesign.key");
const crtPath = join(outDir, "dev-codesign.crt");
const p12Path = join(outDir, "dev-codesign.p12");
const password = randomBytes(18).toString("base64url");

const subject = "/C=IT/O=MailCripty/CN=MailCripty Development (self-signed)";

execFileSync(
  "openssl",
  [
    "req", "-x509", "-newkey", "rsa:3072", "-sha256",
    "-days", "825",
    "-nodes",
    "-keyout", keyPath,
    "-out", crtPath,
    "-subj", subject,
    "-addext", "keyUsage=critical,digitalSignature",
    "-addext", "extendedKeyUsage=critical,codeSigning",
  ],
  { stdio: ["ignore", "ignore", "inherit"] },
);

execFileSync(
  "openssl",
  [
    "pkcs12", "-export",
    "-inkey", keyPath,
    "-in", crtPath,
    "-name", "MailCripty Development",
    "-out", p12Path,
    "-passout", "stdin",
  ],
  { input: `${password}\n`, stdio: ["pipe", "ignore", "inherit"] },
);

const b64 = readFileSync(p12Path).toString("base64");
writeFileSync(join(outDir, "dev-codesign.p12.base64"), b64, { mode: 0o600 });

console.log("\n[make-dev-cert] Certificato self-signed di SVILUPPO creato.");
console.log(`  cartella : ${outDir}`);
console.log(`  p12      : ${p12Path}`);
console.log(`  password : ${password}`);
console.log("\nPer firmare subito con questo certificato:");
console.log(`  export WINDOWS_CERT_P12_BASE64="$(cat ${join(outDir, "dev-codesign.p12.base64")})"`);
console.log(`  export WINDOWS_CERT_PASSWORD='${password}'`);
console.log("  node scripts/release-windows.mjs --version 1.0.3");
console.log(
  "\nRicorda: firma self-signed = avviso Windows ancora presente. Non caricare\nquesto certificato nei build secret di produzione.",
);
