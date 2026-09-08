#!/usr/bin/env node
/**
 * Pipeline MSIX alternativa basata su winapp CLI (Microsoft, anteprima pubblica).
 *
 *   node scripts/release-winapp.mjs [--version 1.0.3] [--dev-cert] [--skip-build]
 *
 * Differenza rispetto a scripts/release-msix.mjs:
 *   - release-msix.mjs  → electron-builder + makeappx.exe del Windows SDK
 *   - release-winapp.mjs→ winapp CLI ufficiale Microsoft (github.com/microsoft/winappCli)
 *
 * Le due vie convivono: questa serve a confrontare il risultato e a preparare
 * il passaggio quando winapp uscirà dall'anteprima. Il pacchetto per il
 * Microsoft Store NON va firmato (firma Microsoft in fase di pubblicazione);
 * usare --dev-cert solo per prove locali di installazione.
 *
 * Identità Partner Center via variabili d'ambiente (come release-msix.mjs):
 *   MSIX_IDENTITY_NAME   es. 12345Nome.MailCripty
 *   MSIX_PUBLISHER       es. CN=ABCD1234-...
 *   MSIX_PUBLISHER_NAME  es. MAILCRIPTY
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name) => {
  const i = argv.indexOf(name);
  return i !== -1 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : undefined;
};

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = value("--version") ?? pkg.version;

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`[winapp] Versione non valida: ${version} (atteso 1.0.3)`);
  process.exit(1);
}

if (process.platform !== "win32") {
  console.error(
    "\n[winapp] winapp CLI genera pacchetti MSIX solo su Windows 10/11.\n" +
      `         Piattaforma corrente: ${process.platform}.\n\n` +
      "Usa la CI: Actions → «MSIX (Microsoft Store)» → Run workflow.\n" +
      "Il job «build-msix-winapp» esegue questa stessa pipeline su runner Windows.\n\n" +
      "Dettagli: docs/msix-winapp-cli.md",
  );
  process.exit(2);
}

const identityName = process.env.MSIX_IDENTITY_NAME ?? "MAILCRIPTY.MailCripty";
const publisher = process.env.MSIX_PUBLISHER ?? "CN=MAILCRIPTY";
const publisherName = process.env.MSIX_PUBLISHER_NAME ?? "MAILCRIPTY";

if (!process.env.MSIX_IDENTITY_NAME) {
  console.warn(
    "[winapp] MSIX_IDENTITY_NAME / MSIX_PUBLISHER / MSIX_PUBLISHER_NAME non impostati:\n" +
      "         identità placeholder, pacchetto valido solo per prove locali.",
  );
}

const run = (cmd, args) => {
  console.log(`\n> ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd: root, stdio: "inherit", shell: true });
};

// 1) Cartella applicativa non impacchettata (electron-builder target "dir").
const unpacked = join(root, "electron-release", "win-unpacked");
if (!flag("--skip-build")) {
  run("npx", [
    "electron-builder",
    "--win",
    "dir",
    "--x64",
    "--config",
    "electron-builder.yml",
    `-c.extraMetadata.version=${version}`,
  ]);
}
if (!existsSync(unpacked)) {
  console.error(`\n[winapp] Cartella non trovata: ${unpacked}. Esegui senza --skip-build.`);
  process.exit(3);
}

// 2) winapp CLI: usato via npx, così non entra nelle dipendenze del sito
//    (il pacchetto npm è Windows-only e romperebbe l'install su Linux).
const winapp = (args) => run("npx", ["--yes", "@microsoft/winappcli", ...args]);

// 3) Manifesto del pacchetto: identità, editore e versione a 4 cifre.
winapp([
  "manifest",
  "generate",
  JSON.stringify(unpacked).replaceAll('"', '"'),
  "--package-name",
  identityName,
  "--publisher-name",
  publisher,
  "--version",
  `${version}.0`,
  "--description",
  "MailCripty - Email cifrata end-to-end",
  "--entrypoint",
  "MailCripty.exe",
  "--if-exists",
  "Overwrite",
]);

// 4) Certificato di prova solo se richiesto esplicitamente.
const devCert = join(root, "electron-release", "winapp-dev.pfx");
if (flag("--dev-cert")) {
  winapp([
    "cert",
    "generate",
    "--publisher",
    publisher,
    "--output",
    devCert,
    "--install",
    "--if-exists",
    "Overwrite",
  ]);
}

// 5) Pacchetto MSIX.
const output = join(root, "electron-release", `MailCripty-${version}-winapp-x64.msix`);
winapp([
  "pack",
  unpacked,
  "--manifest",
  join(unpacked, "Package.appxmanifest"),
  "--executable",
  "MailCripty.exe",
  "--output",
  output,
  ...(flag("--dev-cert") ? ["--cert", devCert] : []),
]);

console.log(
  `\n[winapp] Pacchetto pronto: ${output}\n` +
    `         Editore: ${publisherName}\n` +
    (flag("--dev-cert")
      ? "         Firmato con certificato di prova: NON caricabile nel Partner Center.\n"
      : "         Non firmato: caricalo nel Partner Center, sarà Microsoft a firmarlo.\n"),
);
