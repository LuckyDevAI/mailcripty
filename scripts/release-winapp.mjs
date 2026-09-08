#!/usr/bin/env node
/**
 * Creazione del pacchetto Windows (MSIX) di MailCripty con winapp CLI.
 *
 *   node scripts/release-winapp.mjs [--versione 1.0.3] [--certificato-prova]
 *                                   [--salta-build] [--senza-domande]
 *
 * Tutte le domande e tutti i messaggi sono in italiano.
 * Le vecchie opzioni in inglese (--version, --dev-cert, --skip-build) restano
 * accettate per compatibilità con la CI.
 *
 * Due vie di rilascio convivono:
 *   - release-msix.mjs   → electron-builder + makeappx.exe del Windows SDK
 *   - release-winapp.mjs → winapp CLI ufficiale Microsoft
 *
 * Identità del Partner Center via variabili d'ambiente:
 *   MSIX_IDENTITY_NAME   es. 12345Nome.MailCripty
 *   MSIX_PUBLISHER       es. CN=ABCD1234-...
 *   MSIX_PUBLISHER_NAME  es. MAILCRIPTY
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const root = resolve(import.meta.dirname, "..");
const argv = process.argv.slice(2);

const flag = (...nomi) => nomi.some((n) => argv.includes(n));
const valore = (...nomi) => {
  for (const nome of nomi) {
    const i = argv.indexOf(nome);
    if (i !== -1 && argv[i + 1] && !argv[i + 1].startsWith("--")) return argv[i + 1];
  }
  return undefined;
};

const certificatoProva = flag("--certificato-prova", "--dev-cert");
const saltaBuild = flag("--salta-build", "--skip-build");
const senzaDomande = flag("--senza-domande", "--no-prompt") || !stdin.isTTY;

const ok = (t) => console.log(`  ✔ ${t}`);
const info = (t) => console.log(`  · ${t}`);
const passo = (n, t) => console.log(`\n[${n}/5] ${t}`);
const errore = (t) => console.error(`\nERRORE — ${t}\n`);

console.log("\n══ MailCripty · pacchetto Windows (MSIX) ══");

// ─── Controllo del sistema ────────────────────────────────────────────────────
if (process.platform !== "win32") {
  errore(
    "questo strumento crea pacchetti Windows e funziona solo su Windows 10 o 11.\n" +
      `Sistema rilevato: ${process.platform}.\n\n` +
      "Come procedere: apri su GitHub la scheda «Actions», scegli «MSIX (Microsoft Store)»\n" +
      "e avvia il flusso: il passaggio «build-msix-winapp» esegue esattamente questa\n" +
      "procedura su una macchina Windows e ti lascia scaricare il pacchetto.\n\n" +
      "Guida completa: docs/msix-winapp-cli.md",
  );
  process.exit(2);
}

// ─── Versione ─────────────────────────────────────────────────────────────────
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const rl = senzaDomande ? null : createInterface({ input: stdin, output: stdout });
const chiedi = async (domanda, predefinito) => {
  if (!rl) return predefinito;
  const risposta = (await rl.question(`  ${domanda} [${predefinito}]: `)).trim();
  return risposta || predefinito;
};

let versione = valore("--versione", "--version") ?? pkg.version;
if (!valore("--versione", "--version")) {
  versione = await chiedi("Numero di versione da pubblicare", pkg.version);
}
if (!/^\d+\.\d+\.\d+$/.test(versione)) {
  errore(`numero di versione non valido: «${versione}». Formato atteso: 1.0.3`);
  rl?.close();
  process.exit(1);
}

// ─── Identità del Partner Center ──────────────────────────────────────────────
let nomeIdentita = process.env.MSIX_IDENTITY_NAME ?? "";
let editore = process.env.MSIX_PUBLISHER ?? "";
let nomeEditore = process.env.MSIX_PUBLISHER_NAME ?? "";

if (!nomeIdentita || !editore || !nomeEditore) {
  console.log(
    "\nDati di pubblicazione mancanti. Li trovi nel Partner Center di Microsoft,\n" +
      "alla voce «Identità dell'app». Premi Invio per usare i valori di prova.",
  );
  nomeIdentita = await chiedi("Nome identità (es. 12345Nome.MailCripty)", nomeIdentita || "MAILCRIPTY.MailCripty");
  editore = await chiedi("Editore (es. CN=ABCD1234-...)", editore || "CN=MAILCRIPTY");
  nomeEditore = await chiedi("Nome editore visibile", nomeEditore || "MAILCRIPTY");
}

const identitaDiProva = nomeIdentita === "MAILCRIPTY.MailCripty";
rl?.close();

console.log("\nRiepilogo:");
info(`versione ............ ${versione}`);
info(`identità ............ ${nomeIdentita}${identitaDiProva ? "  (valori di prova)" : ""}`);
info(`editore ............. ${editore}`);
info(`firma di prova ...... ${certificatoProva ? "sì (solo per installare in locale)" : "no (firmerà Microsoft)"}`);

// ─── Esecuzione comandi ───────────────────────────────────────────────────────
const esegui = (descrizione, comando, argomenti) => {
  info(descrizione);
  try {
    execFileSync(comando, argomenti, { cwd: root, stdio: "inherit", shell: true });
  } catch {
    errore(
      `${descrizione} non è riuscito.\n` +
        "Controlla i messaggi qui sopra. Cause più frequenti:\n" +
        " · Node non aggiornato (serve la versione 20 o successiva)\n" +
        " · connessione assente durante lo scaricamento degli strumenti Microsoft\n" +
        " · dati di pubblicazione diversi da quelli registrati nel Partner Center",
    );
    process.exit(4);
  }
};

const winapp = (descrizione, argomenti) =>
  esegui(descrizione, "npx", ["--yes", "@microsoft/winappcli", ...argomenti]);

// 1) Preparazione dell'applicazione
passo(1, "Preparazione dell'applicazione desktop");
const cartellaApp = join(root, "electron-release", "win-unpacked");
if (saltaBuild) {
  info("passaggio saltato su richiesta (--salta-build)");
} else {
  esegui("costruzione dell'applicazione", "npx", [
    "electron-builder",
    "--win",
    "dir",
    "--x64",
    "--config",
    "electron-builder.yml",
    `-c.extraMetadata.version=${versione}`,
  ]);
}
if (!existsSync(cartellaApp)) {
  errore(
    `cartella dell'applicazione non trovata:\n${cartellaApp}\n\n` +
      "Riesegui il comando senza «--salta-build».",
  );
  process.exit(3);
}
const eseguibile = join(cartellaApp, "MailCripty.exe");
if (!existsSync(eseguibile)) {
  errore(
    `programma principale non trovato:\n${eseguibile}\n\n` +
      "La costruzione dell'applicazione non è andata a buon fine: riesegui senza «--salta-build».",
  );
  process.exit(3);
}
ok("applicazione pronta");

// 2) Scheda identificativa del pacchetto
passo(2, "Scrittura della scheda identificativa del pacchetto");
winapp("creazione della scheda", [
  "manifest",
  "generate",
  cartellaApp,
  "--package-name",
  nomeIdentita,
  "--publisher-name",
  editore,
  "--version",
  `${versione}.0`,
  "--description",
  "MailCripty - Email cifrata end-to-end",
  "--entrypoint",
  "MailCripty.exe",
  "--if-exists",
  "Overwrite",
]);
ok("scheda scritta");

// 3) Certificato di prova (facoltativo)
const certificato = join(root, "electron-release", "winapp-dev.pfx");
passo(3, "Certificato di prova");
if (certificatoProva) {
  winapp("creazione e installazione del certificato di prova", [
    "cert",
    "generate",
    "--publisher",
    editore,
    "--output",
    certificato,
    "--install",
    "--if-exists",
    "Overwrite",
  ]);
  ok("certificato di prova pronto");
} else {
  info("non richiesto: il pacchetto sarà firmato da Microsoft alla pubblicazione");
}

// 4) Creazione del pacchetto
passo(4, "Creazione del pacchetto MSIX");
const pacchetto = join(root, "electron-release", `MailCripty-${versione}-winapp-x64.msix`);
winapp("impacchettamento", [
  "pack",
  cartellaApp,
  "--manifest",
  join(cartellaApp, "Package.appxmanifest"),
  "--executable",
  "MailCripty.exe",
  "--output",
  pacchetto,
  ...(certificatoProva ? ["--cert", certificato] : []),
]);
ok("pacchetto creato");

// 5) Istruzioni finali
passo(5, "Fatto");
console.log(`\nPacchetto: ${pacchetto}`);
console.log(`Editore:   ${nomeEditore}\n`);

if (certificatoProva) {
  console.log(
    "Come installarlo su questo computer:\n" +
      "  1. fai doppio clic sul file .msix\n" +
      "  2. conferma con «Installa»\n" +
      "  3. MailCripty compare nel menu Start\n\n" +
      "Attenzione: firmato con un certificato di prova, quindi NON caricabile\n" +
      "nel Microsoft Store. Per la pubblicazione rigenera il pacchetto senza\n" +
      "«--certificato-prova».",
  );
} else if (identitaDiProva) {
  console.log(
    "Pacchetto creato con dati di prova: va bene per una verifica interna,\n" +
      "ma per il Microsoft Store servono i valori reali del Partner Center.\n" +
      "Per installarlo subito su questo computer rigenera il pacchetto\n" +
      "aggiungendo «--certificato-prova».",
  );
} else {
  console.log(
    "Come pubblicarlo:\n" +
      "  1. entra nel Partner Center Microsoft\n" +
      "  2. apri l'invio dell'app MailCripty\n" +
      "  3. carica questo file: sarà Microsoft a firmarlo\n\n" +
      "Firmato da Microsoft, l'installazione sui computer degli utenti avviene\n" +
      "senza l'avviso «editore sconosciuto».",
  );
}
console.log("");
