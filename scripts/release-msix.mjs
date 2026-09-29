#!/usr/bin/env node
/**
 * Pipeline MSIX (Microsoft Store) di MailCripty.
 *
 *   node scripts/release-msix.mjs [--version 1.0.3]
 *
 * Produce electron-release/MailCripty-<versione>-x64.appx, pronto per l'upload
 * nel Partner Center. Nel Microsoft Store la firma la applica Microsoft: il
 * pacchetto caricato NON deve essere firmato con un certificato proprio ed è
 * per questo che l'avviso "editore sconosciuto" sparisce.
 *
 * Identità del pacchetto: valori assegnati dal Partner Center
 * (Prodotto → Identità dell'app), passati come variabili d'ambiente:
 *   MSIX_IDENTITY_NAME       es. 12345Nome.MailCripty
 *   MSIX_PUBLISHER           es. CN=ABCD1234-...   (Publisher ID esatto)
 *   MSIX_PUBLISHER_NAME      es. MAILCRIPTY
 * Senza questi valori si può comunque generare un pacchetto di prova
 * (identità placeholder) utile solo a validare la build, NON caricabile.
 *
 * Requisiti: la creazione dell'.appx richiede Windows 10/11 con Windows SDK
 * (makeappx/signtool). Su Linux/macOS lo script si ferma e lo spiega.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ensureMakeAppx } from "./lib/windows-sdk.mjs";

const root = resolve(import.meta.dirname, "..");
const argv = process.argv.slice(2);
const vi = argv.indexOf("--version");
const version =
  vi !== -1 && argv[vi + 1]
    ? argv[vi + 1]
    : JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`[msix] Versione non valida: ${version} (atteso 1.0.3)`);
  process.exit(1);
}

const identityName = process.env.MSIX_IDENTITY_NAME;
const publisher = process.env.MSIX_PUBLISHER;
const publisherName = process.env.MSIX_PUBLISHER_NAME;

if (!identityName || !publisher || !publisherName) {
  console.warn(
    "[msix] MSIX_IDENTITY_NAME / MSIX_PUBLISHER / MSIX_PUBLISHER_NAME non impostati:\n" +
      "       il pacchetto userà l'identità placeholder di electron-builder e\n" +
      "       verrà rifiutato dal Partner Center. Serve solo per test locali.",
  );
}

if (process.platform !== "win32") {
  console.error(
    "\n[msix] Il pacchetto .appx/.msix si genera solo su Windows 10/11 con Windows SDK\n" +
      "       (makeappx.exe). Su questa macchina (" +
      process.platform +
      ") la build non è possibile.\n\n" +
      "Usa la CI: workflow GitHub Actions «MSIX (Microsoft Store)»\n" +
      "  Actions → MSIX (Microsoft Store) → Run workflow (versione facoltativa)\n" +
      "  Il runner Windows installa da solo il Windows SDK e pubblica l'.appx\n" +
      "  come artifact scaricabile.\n\n" +
      "Dettagli completi: docs/msix-microsoft-store.md",
  );
  process.exit(2);
}

// Windows SDK: individuato o installato automaticamente (anche in CI).
try {
  ensureMakeAppx({ allowInstall: !argv.includes("--skip-sdk-install") });
} catch (error) {
  console.error(`\n[msix] ${error.message}`);
  process.exit(3);
}

// Le sostituzioni di identità avvengono via override CLI, così i valori
// riservati del Partner Center non finiscono mai nel repository.
const overrides = [];
if (identityName) overrides.push(`-c.appx.identityName=${identityName}`);
if (publisher) overrides.push(`-c.appx.publisher=${publisher}`);
if (publisherName) overrides.push(`-c.appx.publisherDisplayName=${publisherName}`);

// Su Windows l'eseguibile è npx.cmd: senza shell né estensione lo spawn fallisce con ENOENT.
const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
execFileSync(
  npxBin,
  [
    "electron-builder",
    "--win",
    "appx",
    "--config",
    "electron-builder.yml",
    `-c.extraMetadata.version=${version}`,
    ...overrides,
  ],
  { cwd: root, stdio: "inherit", shell: process.platform === "win32" },
);

console.log(
  `\n[msix] Pacchetto pronto in electron-release/. Caricalo nel Partner Center\n` +
    `       (Invii → Pacchetti). Microsoft firmerà l'MSIX: nessun avviso "editore sconosciuto".`,
);
