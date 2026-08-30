#!/usr/bin/env node
/**
 * Firma digitale (Authenticode) dei binari Windows di MailCripty.
 *
 * Il certificato NON viene mai salvato nel repository: viene letto a runtime
 * dai build secret del workspace e scritto in una directory temporanea fuori
 * dal progetto, che viene cancellata anche in caso di errore.
 *
 * Build secret richiesti (Workspace Settings -> Build Secrets):
 *   WINDOWS_CERT_P12_BASE64  -> contenuto del .pfx/.p12 codificato in base64
 *   WINDOWS_CERT_PASSWORD    -> password del certificato
 * Opzionali:
 *   WINDOWS_CERT_TIMESTAMP_URL (default: http://timestamp.digicert.com)
 *
 * Uso:
 *   node scripts/sign-windows.mjs <file.exe> [altri file...]
 *
 * Se i secret non sono configurati lo script esce con codice 0 e lascia il
 * binario non firmato (build "portable" come oggi), così la pipeline non si
 * rompe finché il certificato non è disponibile.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Uso: node scripts/sign-windows.mjs <file.exe> [...]");
  process.exit(1);
}

const b64 = process.env.WINDOWS_CERT_P12_BASE64;
const password = process.env.WINDOWS_CERT_PASSWORD;
const timestampUrl = process.env.WINDOWS_CERT_TIMESTAMP_URL || "http://timestamp.digicert.com";

if (!b64 || !password) {
  console.warn(
    "[sign-windows] Build secret assenti (WINDOWS_CERT_P12_BASE64 / WINDOWS_CERT_PASSWORD): binari lasciati NON firmati.",
  );
  process.exit(0);
}

for (const f of files) {
  if (!existsSync(f)) {
    console.error(`[sign-windows] File non trovato: ${f}`);
    process.exit(1);
  }
}

// Directory temporanea fuori dal repo -> il .pfx non finisce mai in git né nei bundle.
const workDir = mkdtempSync(join(tmpdir(), "mc-sign-"));
const certPath = join(workDir, "codesign.p12");

try {
  writeFileSync(certPath, Buffer.from(b64, "base64"), { mode: 0o600 });

  for (const file of files) {
    const signed = `${file}.signed`;
    console.log(`[sign-windows] Firma di ${file}...`);
    execFileSync(
      "osslsigncode",
      [
        "sign",
        "-pkcs12", certPath,
        "-readpass", "/dev/stdin",
        "-h", "sha256",
        "-n", "MailCripty",
        "-i", "https://mailcripty.com",
        "-ts", timestampUrl,
        "-in", file,
        "-out", signed,
      ],
      { input: `${password}\n`, stdio: ["pipe", "inherit", "inherit"] },
    );
    execFileSync("mv", [signed, file]);
    console.log(`[sign-windows] OK: ${file}`);
  }
} finally {
  // Cancella sempre certificato e directory temporanea, anche su errore.
  rmSync(workDir, { recursive: true, force: true });
}
