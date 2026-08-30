const { app, BrowserWindow, Menu, shell, session, dialog, net } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");

const APP_URL = process.env.MAILCRIPTY_URL || "https://mailcripty.lovable.app";
const UPDATE_FEED = `${APP_URL}/api/public/desktop-version`;
const UPDATE_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 ore
let updateNotifiedFor = null;

function compareVersions(a, b) {
  const pa = String(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const request = net.request(url);
    let body = "";
    request.on("response", (response) => {
      response.on("data", (chunk) => (body += chunk.toString()));
      response.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(err);
        }
      });
    });
    request.on("error", reject);
    request.end();
  });
}

async function checkForUpdates({ silent = true } = {}) {
  let info;
  try {
    info = await fetchJson(UPDATE_FEED);
  } catch {
    if (!silent) {
      dialog.showMessageBox(mainWindow ?? undefined, {
        type: "warning",
        title: "MailCripty",
        message: "Impossibile verificare gli aggiornamenti.",
        detail: "Controlla la connessione a internet e riprova.",
        buttons: ["OK"],
      });
    }
    return;
  }

  const current = app.getVersion();
  const latest = info && info.version;
  if (!latest || compareVersions(latest, current) <= 0) {
    if (!silent) {
      dialog.showMessageBox(mainWindow ?? undefined, {
        type: "info",
        title: "MailCripty",
        message: "MailCripty è aggiornato.",
        detail: `Versione installata ${current}.`,
        buttons: ["OK"],
      });
    }
    return;
  }

  if (silent && updateNotifiedFor === latest) return;
  updateNotifiedFor = latest;

  const url =
    (info.downloads && info.downloads[process.platform]) || `${APP_URL}/#desktop`;

  const { response } = await dialog.showMessageBox(mainWindow ?? undefined, {
    type: "info",
    title: "Aggiornamento disponibile",
    message: `È disponibile MailCripty ${latest}.`,
    detail:
      (info.notes ? `${info.notes}\n\n` : "") +
      `Versione installata: ${current}. Scarica il nuovo pacchetto e sostituisci l'app: i tuoi dati e la sessione restano invariati.`,
    buttons: ["Scarica ora", "Più tardi"],
    defaultId: 0,
    cancelId: 1,
  });

  if (response === 0) shell.openExternal(url);
}
const ALLOWED_HOSTS = new Set([
  "mailcripty.lovable.app",
  "accounts.google.com",
  "appleid.apple.com",
]);

function isAllowed(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    return ALLOWED_HOSTS.has(u.hostname) || u.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

const OFFLINE_PAGE = `data:text/html;charset=utf-8,${encodeURIComponent(`
<!doctype html><html lang="it"><head><meta charset="utf-8"><title>MailCripty</title>
<style>
html,body{height:100%;margin:0}
body{display:flex;align-items:center;justify-content:center;background:#060d1c;color:#dbe6ff;
font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:center}
.box{max-width:420px;padding:32px}
h1{font-size:20px;letter-spacing:.08em;text-transform:uppercase;color:#7fb0ff}
p{opacity:.75;line-height:1.6}
button{margin-top:20px;padding:10px 22px;border:0;border-radius:10px;background:#2f6bff;color:#fff;font-size:14px;cursor:pointer}
</style></head><body><div class="box">
<h1>Connessione assente</h1>
<p>MailCripty non riesce a raggiungere i server sicuri. Controlla la connessione a internet e riprova.</p>
<button onclick="location.reload()">Riprova</button>
</div></body></html>`)}`;

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 940,
    minHeight: 620,
    title: "MailCripty",
    backgroundColor: "#060d1c",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    autoHideMenuBar: process.platform !== "darwin",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  mainWindow.loadURL(APP_URL);

  mainWindow.webContents.on("did-fail-load", (_e, code, _desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3) {
      mainWindow.loadURL(OFFLINE_PAGE);
    }
  });

  // Link esterni nel browser di sistema
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isAllowed(url) && !url.startsWith("data:")) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function buildMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    {
      label: "File",
      submenu: [
        {
          label: "Ricarica",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow && mainWindow.loadURL(APP_URL),
        },
        { type: "separator" },
        isMac ? { role: "close", label: "Chiudi" } : { role: "quit", label: "Esci" },
      ],
    },
    {
      label: "Modifica",
      submenu: [
        { role: "undo", label: "Annulla" },
        { role: "redo", label: "Ripeti" },
        { type: "separator" },
        { role: "cut", label: "Taglia" },
        { role: "copy", label: "Copia" },
        { role: "paste", label: "Incolla" },
        { role: "selectAll", label: "Seleziona tutto" },
      ],
    },
    {
      label: "Visualizza",
      submenu: [
        { role: "resetZoom", label: "Zoom normale" },
        { role: "zoomIn", label: "Aumenta zoom" },
        { role: "zoomOut", label: "Riduci zoom" },
        { type: "separator" },
        { role: "togglefullscreen", label: "Schermo intero" },
      ],
    },
    {
      label: "Aiuto",
      submenu: [
        {
          label: "Controlla aggiornamenti…",
          click: () => checkForUpdates({ silent: false }),
        },
        { type: "separator" },
        {
          label: "Sito MailCripty",
          click: () => shell.openExternal("https://mailcripty.lovable.app"),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    // Sessione persistente: nessuna esecuzione di permessi non richiesti
    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
      callback(permission === "clipboard-read" || permission === "notifications");
    });
    buildMenu();
    createWindow();

    // Aggiornamenti: controllo all'avvio e ogni 6 ore
    setTimeout(() => checkForUpdates({ silent: true }), 8000);
    setInterval(() => checkForUpdates({ silent: true }), UPDATE_INTERVAL_MS);


    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("web-contents-created", (_e, contents) => {
    contents.on("will-attach-webview", (event) => event.preventDefault());
  });
}
