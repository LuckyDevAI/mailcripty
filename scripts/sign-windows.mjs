#!/usr/bin/env node
/**
 * Firma digitale (Authenticode) dei binari Windows di MailCripty.
 *
 * Certificato e password NON stanno mai nel repository: vengono letti a runtime
 * dai build secret del workspace e scritti in una directory temporanea di
 * sistema (permessi 600), cancellata sempre, anche in caso di errore.
 *
 * Build secret (Workspace Settings -> Build Secrets):
 *   WINDOWS_CERT_P12_BASE64     -> .pfx/.p12 codificato in base64
 *   WINDOWS_CERT_PASSWORD       -> password del certificato
 *   WINDOWS_CERT_TIMESTAMP_URL  -> opzionale (default: http://timestamp.digicert.com)
 *
 * Uso:
 *   node scripts/sign-windows.mjs <file.exe> [altri file...]
 *
 * Firma con `signtool` su Windows, con `osslsigncode` su Linux/macOS.
 * Se i secret mancano esce con codice 0 lasciando i binari non firmati.
 */
import { execFileSync, execSync } from "node:child_process";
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

function hasCommand(cmd) {
  try {
    execSync(process.platform === "win32" ? `where ${cmd}` : `command -v ${cmd}`, {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

const useSigntool = process.platform === "win32" && hasCommand("signtool");

// Su Linux/macOS `osslsigncode` può non essere installato: in quel caso viene
// eseguito al volo tramite nix, così la pipeline non richiede setup manuale.
let osslCmd = "osslsigncode";
let osslPrefix = [];
if (!useSigntool && !hasCommand("osslsigncode")) {
  if (hasCommand("nix")) {
    osslCmd = "nix";
    osslPrefix = ["run", "nixpkgs#osslsigncode", "--"];
    console.log("[sign-windows] osslsigncode non installato: uso `nix run nixpkgs#osslsigncode`.");
  } else {
    console.error(
      "[sign-windows] Nessun firmatario disponibile: serve `signtool` (Windows) oppure `osslsigncode` (Linux/macOS).",
    );
    process.exit(1);
  }
}


// Directory temporanea fuori dal repo -> il .p12 non finisce mai in git né nei bundle.
const workDir = mkdtempSync(join(tmpdir(), "mc-sign-"));
const certPath = join(workDir, "codesign.p12");
const passPath = join(workDir, "codesign.pass");

try {
  writeFileSync(certPath, Buffer.from(b64.trim(), "base64"), { mode: 0o600 });
  // La password sta in un file 600 nella stessa temp dir: /dev/stdin non e'
  // leggibile quando osslsigncode gira dentro un wrapper (es. `nix run`).
  writeFileSync(passPath, password, { mode: 0o600 });

  for (const file of files) {
    console.log(`[sign-windows] Firma di ${file}...`);

    if (useSigntool) {
      // La password passa come argomento del processo, non nel log del comando.
      execFileSync(
        "signtool",
        [
          "sign",
          "/f", certPath,
          "/p", password,
          "/tr", timestampUrl,
          "/td", "sha256",
          "/fd", "sha256",
          "/d", "MailCripty",
          "/du", "https://mailcripty.com",
          file,
        ],
        { stdio: ["ignore", "inherit", "inherit"] },
      );
    } else {
      const signed = `${file}.signed`;
      execFileSync(
        osslCmd,
        [
          ...osslPrefix,
          "sign",
          "-pkcs12", certPath,
          "-readpass", passPath,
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
    }

    console.log(`[sign-windows] OK: ${file}`);
  }
} catch (error) {
  console.error("[sign-windows] Errore durante la firma:", error.message);
  process.exitCode = 1;
} finally {
  // Cancella sempre certificato e directory temporanea, anche su errore.
  try {
    rmSync(workDir, { recursive: true, force: true });
    console.log("[sign-windows] Certificato temporaneo rimosso.");
  } catch (cleanupError) {
    console.warn("[sign-windows] Pulizia temporanei fallita:", cleanupError.message);
  }
}
