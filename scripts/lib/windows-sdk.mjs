/**
 * Individuazione (e installazione automatica) di makeappx.exe del Windows SDK.
 *
 * Serve a rendere `npm run release:msix` eseguibile in CI senza passaggi
 * manuali: se lo strumento non c'è, viene installato in modalità silenziosa.
 *
 * Ordine di ricerca:
 *   1. MAKEAPPX_PATH             (override esplicito, percorso completo)
 *   2. makeappx.exe già nel PATH
 *   3. C:\Program Files (x86)\Windows Kits\10\bin\<versione>\x64\makeappx.exe
 *      (e la variante 64-bit di Program Files), versione più recente per prima
 *
 * Se manca, si tenta l'installazione in quest'ordine:
 *   winget → choco → download diretto di winsdksetup.exe (installazione /quiet)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";

const KIT_ROOTS = [
  "C:\\Program Files (x86)\\Windows Kits\\10\\bin",
  "C:\\Program Files\\Windows Kits\\10\\bin",
];

const WINGET_PACKAGE = "Microsoft.WindowsSDK.10.0.22621";
const CHOCO_PACKAGE = "windows-sdk-10-version-2104-windowssdk";
const WINSDK_SETUP_URL = "https://go.microsoft.com/fwlink/?linkid=2196241"; // winsdksetup.exe

function log(message) {
  console.log(`[sdk] ${message}`);
}

/** Confronta versioni tipo 10.0.22621.0 in ordine decrescente. */
function compareVersions(a, b) {
  const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function fromPathEnv() {
  const result = spawnSync("where", ["makeappx.exe"], { encoding: "utf8" });
  if (result.status !== 0 || !result.stdout) return null;
  const first = result.stdout.split(/\r?\n/).find((line) => line.trim().endsWith("makeappx.exe"));
  return first && existsSync(first.trim()) ? first.trim() : null;
}

function fromWindowsKits() {
  const candidates = [];
  for (const root of KIT_ROOTS) {
    if (!existsSync(root)) continue;
    let entries = [];
    try {
      entries = readdirSync(root, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      for (const arch of ["x64", "x86"]) {
        const exe = join(root, entry.name, arch, "makeappx.exe");
        if (existsSync(exe)) candidates.push({ version: entry.name, exe });
      }
    }
    // Alcuni SDK molto vecchi mettono makeappx direttamente in bin\x64.
    for (const arch of ["x64", "x86"]) {
      const exe = join(root, arch, "makeappx.exe");
      if (existsSync(exe)) candidates.push({ version: "0.0.0", exe });
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => compareVersions(a.version, b.version));
  return candidates[0].exe;
}

/** Ricerca senza installare. Ritorna il percorso di makeappx.exe o null. */
export function findMakeAppx() {
  const override = process.env.MAKEAPPX_PATH;
  if (override && existsSync(override)) return override;
  return fromPathEnv() ?? fromWindowsKits();
}

function tryCommand(label, cmd, args) {
  const probe = spawnSync(cmd, ["--version"], { encoding: "utf8", shell: true });
  if (probe.error || probe.status === undefined || probe.status === null) {
    log(`${label}: non disponibile, provo il metodo successivo.`);
    return false;
  }
  log(`${label}: installazione del Windows SDK in corso (può richiedere alcuni minuti)...`);
  const run = spawnSync(cmd, args, { stdio: "inherit", shell: true });
  if (run.status !== 0) {
    log(`${label}: installazione non riuscita (codice ${run.status}).`);
    return false;
  }
  return true;
}

function installViaWinget() {
  return tryCommand("winget", "winget", [
    "install",
    "--id",
    WINGET_PACKAGE,
    "--exact",
    "--source",
    "winget",
    "--accept-package-agreements",
    "--accept-source-agreements",
    "--disable-interactivity",
    "--silent",
  ]);
}

function installViaChoco() {
  return tryCommand("choco", "choco", ["install", CHOCO_PACKAGE, "-y", "--no-progress"]);
}

function installViaDirectDownload() {
  log("download diretto di winsdksetup.exe da Microsoft...");
  const dir = mkdtempSync(join(tmpdir(), "winsdk-"));
  const setup = join(dir, "winsdksetup.exe");
  const ps = [
    "-NoProfile",
    "-NonInteractive",
    "-Command",
    `$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri '${WINSDK_SETUP_URL}' -OutFile '${setup}'`,
  ];
  const dl = spawnSync("powershell", ps, { stdio: "inherit" });
  if (dl.status !== 0 || !existsSync(setup)) {
    log("download di winsdksetup.exe non riuscito.");
    return false;
  }
  const run = spawnSync(
    setup,
    [
      "/features",
      "OptionId.MSIXPackagingTool",
      "OptionId.WindowsSoftwareLogoToolkit",
      "/quiet",
      "/norestart",
      "/ceip",
      "off",
    ],
    { stdio: "inherit" },
  );
  if (run.status !== 0) {
    log(`installer SDK terminato con codice ${run.status}.`);
    return false;
  }
  return true;
}

/**
 * Garantisce la presenza di makeappx.exe.
 *
 * @param {{ allowInstall?: boolean }} [options]
 * @returns {string} percorso completo di makeappx.exe
 * @throws {Error} se non è disponibile e non è installabile
 */
export function ensureMakeAppx(options = {}) {
  const allowInstall = options.allowInstall !== false;

  let exe = findMakeAppx();
  if (exe) {
    log(`makeappx.exe trovato: ${exe}`);
    addToPath(exe);
    return exe;
  }

  if (!allowInstall) {
    throw new Error(
      "makeappx.exe non trovato e installazione disabilitata (--skip-sdk-install).\n" +
        "Installa il Windows SDK oppure imposta MAKEAPPX_PATH sul percorso completo.",
    );
  }

  log("makeappx.exe non trovato: installo automaticamente il Windows SDK.");
  const installed = installViaWinget() || installViaChoco() || installViaDirectDownload();
  if (!installed) {
    throw new Error(
      "Installazione automatica del Windows SDK non riuscita (winget, choco e download diretto).\n" +
        "Installa manualmente il Windows SDK 10 (componente MSIX Packaging Tools),\n" +
        "oppure imposta MAKEAPPX_PATH sul percorso completo di makeappx.exe.",
    );
  }

  exe = findMakeAppx();
  if (!exe) {
    throw new Error(
      "Windows SDK installato ma makeappx.exe non è stato trovato nei percorsi standard.\n" +
        "Imposta MAKEAPPX_PATH sul percorso completo dell'eseguibile.",
    );
  }
  log(`makeappx.exe installato: ${exe}`);
  addToPath(exe);
  return exe;
}

/** Aggiunge la cartella di makeappx.exe al PATH del processo corrente. */
export function addToPath(exePath) {
  const dir = dirname(exePath);
  const current = process.env.PATH ?? "";
  if (!current.split(delimiter).some((p) => p.toLowerCase() === dir.toLowerCase())) {
    process.env.PATH = `${dir}${delimiter}${current}`;
  }
  // In GitHub Actions rende il percorso disponibile anche agli step successivi.
  const githubPath = process.env.GITHUB_PATH;
  if (githubPath) {
    try {
      writeFileSync(githubPath, `${dir}\n`, { flag: "a" });
    } catch {
      /* non bloccante */
    }
  }
  return dir;
}

/** Utile per diagnostica: stampa la versione dello strumento. */
export function makeAppxVersion(exePath) {
  try {
    return execFileSync(exePath, ["/?"], { encoding: "utf8" }).split(/\r?\n/)[1]?.trim() ?? "";
  } catch {
    return "";
  }
}
