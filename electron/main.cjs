const { app, BrowserWindow, Menu, shell, session, dialog, net, Notification, ipcMain } = require("electron");

// URL fisso: il contenuto web non può far aprire indirizzi arbitrari.
ipcMain.on("open-plans-in-browser", () => {
  shell.openExternal("https://mailcripty.com/piani");
});
const path = require("path");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");

// Passkey / Windows Hello (WebAuthn) e integrazione con i gestori di password
app.commandLine.appendSwitch(
  "enable-features",
  "WebAuthenticationWindowsHello,WebAuthenticationPRF,AutofillEnableAccountWalletStorage,PasswordManagerEnableReceiverService",
);
app.commandLine.appendSwitch("enable-blink-features", "CredentialManagement");

const APP_URL = process.env.MAILCRIPTY_URL || "https://mailcripty.lovable.app";
const UPDATE_FEED = `${APP_URL}/api/public/desktop-version`;
const UPDATE_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 ore
let updateNotifiedFor = null;
let availableVersion = null; // ultima versione disponibile sul server (se più recente)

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

// Chiavi pubbliche Ed25519 (SPKI base64) delle release MailCripty.
// Sono pinnate nell'app: le chiavi inviate dal server NON vengono mai usate.
// Elenco (non una sola chiave) per permettere la rotazione senza rompere le
// installazioni esistenti: durante una rotazione il server pubblica più firme
// e il client accetta quella corrispondente a una qualsiasi chiave fidata.
const UPDATE_PUBLIC_KEYS_SPKI = [
  "MCowBQYDK2VwAyEA7tyugearnlerT0RYfx2i+uyRxu2X4jISBPHJKKFUhEk=",
];

function verifyWithKey(message, signatureB64, spki) {
  try {
    const key = crypto.createPublicKey({
      key: Buffer.from(spki, "base64"),
      format: "der",
      type: "spki",
    });
    return crypto.verify(
      null,
      Buffer.from(message, "utf8"),
      key,
      Buffer.from(signatureB64, "base64"),
    );
  } catch {
    return false;
  }
}

// Accetta una singola firma o un elenco di firme (rotazione chiavi).
function verifySignature(message, signatures) {
  const list = (Array.isArray(signatures) ? signatures : [signatures]).filter(Boolean);
  return list.some((sig) =>
    UPDATE_PUBLIC_KEYS_SPKI.some((spki) => verifyWithKey(message, sig, spki)),
  );
}


// Scarica in una cartella temporanea calcolando lo SHA-256 in streaming.
function downloadFile(url) {
  return new Promise((resolve, reject) => {
    let target;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") {
        reject(new Error("insecure-url"));
        return;
      }
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mailcripty-update-"));
      const name = path.basename(parsed.pathname) || "mailcripty-update";
      target = path.join(dir, name);
    } catch (err) {
      reject(err);
      return;
    }

    const hash = crypto.createHash("sha256");
    const out = fs.createWriteStream(target);
    const request = net.request(url);

    request.on("response", (response) => {
      if (response.statusCode >= 400) {
        out.destroy();
        reject(new Error(`http-${response.statusCode}`));
        return;
      }
      response.on("data", (chunk) => {
        hash.update(chunk);
        out.write(chunk);
      });
      response.on("end", () => {
        out.end(() => resolve({ path: target, sha256: hash.digest("hex") }));
      });
      response.on("error", reject);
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
    availableVersion = null;
    refreshTitle();
    buildMenu();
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

  // Segnala la nuova versione: titolo finestra, voce di menu e notifica di sistema
  availableVersion = latest;
  refreshTitle();
  buildMenu();

  if (silent && updateNotifiedFor === latest) return;
  updateNotifiedFor = latest;

  // Popup di aggiornamento sospeso su richiesta: solo titolo/voce di menu.
  // Il controllo resta attivo dal menu "Verifica aggiornamenti" (silent: false).
  if (silent) return;

  if (Notification.isSupported()) {
    const notification = new Notification({
      title: `MailCripty ${latest} disponibile`,
      body: info.notes || "Apri l'app per scaricare e verificare l'aggiornamento.",
    });
    notification.on("click", () => {
      if (mainWindow) mainWindow.focus();
    });
    notification.show();
  }

  const url =
    (info.downloads && info.downloads[process.platform]) || `${APP_URL}/#desktop`;

  const pkg = (info.packages && info.packages[process.platform]) || null;

  const { response } = await dialog.showMessageBox(mainWindow ?? undefined, {
    type: "info",
    title: "Aggiornamento disponibile",
    message: `È disponibile MailCripty ${latest}.`,
    detail:
      (info.notes ? `${info.notes}\n\n` : "") +
      `Versione installata: ${current}. Il pacchetto viene scaricato e verificato (checksum SHA-256 + firma Ed25519) prima dell'installazione.`,
    buttons: ["Scarica e verifica", "Più tardi"],
    defaultId: 0,
    cancelId: 1,
  });

  if (response !== 0) return;

  const pkgSignatures = pkg
    ? [...(Array.isArray(pkg.signatures) ? pkg.signatures : []), pkg.signature].filter(Boolean)
    : [];

  if (!pkg || !pkg.url || !pkg.sha256 || pkgSignatures.length === 0) {
    dialog.showMessageBox(mainWindow ?? undefined, {
      type: "error",
      title: "Aggiornamento non verificabile",
      message: "Il manifest di aggiornamento non contiene checksum e firma.",
      detail: "Per sicurezza l'installazione è stata annullata.",
      buttons: ["OK"],
    });
    return;
  }

  let file;
  try {
    file = await downloadFile(pkg.url);
  } catch {
    dialog.showMessageBox(mainWindow ?? undefined, {
      type: "error",
      title: "Download non riuscito",
      message: "Impossibile scaricare il pacchetto di aggiornamento.",
      buttons: ["OK"],
    });
    return;
  }

  const checksumOk = file.sha256.toLowerCase() === String(pkg.sha256).toLowerCase();
  const signatureOk =
    checksumOk && verifySignature(`${latest}|${process.platform}|${file.sha256}`, pkgSignatures);

  if (!checksumOk || !signatureOk) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      /* ignore */
    }
    const { response: fallback } = await dialog.showMessageBox(mainWindow ?? undefined, {
      type: "error",
      title: "Verifica fallita",
      message: !checksumOk
        ? "Checksum del pacchetto non valido."
        : "Firma digitale del pacchetto non valida.",
      detail: !checksumOk
        ? "Il file scaricato non corrisponde alla release ufficiale ed è stato eliminato. Nessun aggiornamento è stato installato."
        : "Questa versione dell'app non riconosce la chiave con cui è firmata la nuova release (chiave di firma ruotata). Il file è stato eliminato: scarica l'aggiornamento dalla pagina ufficiale e verifica lo SHA-256 pubblicato prima di installarlo.",
      buttons: checksumOk ? ["Apri pagina download", "Chiudi"] : ["OK"],
      defaultId: 0,
      cancelId: checksumOk ? 1 : 0,
    });
    if (checksumOk && fallback === 0) shell.openExternal(`${APP_URL}/desktop`);
    return;
  }


  const { response: after } = await dialog.showMessageBox(mainWindow ?? undefined, {
    type: "info",
    title: "Pacchetto verificato",
    message: `MailCripty ${latest} verificato con successo.`,
    detail:
      `Checksum SHA-256 e firma Ed25519 corrispondono alla release ufficiale.\n\n` +
      `SHA-256: ${file.sha256}\n\nFile: ${file.path}\n\n` +
      `Chiudi MailCripty e sostituisci l'applicazione con il pacchetto scaricato: dati e sessione restano invariati.`,
    buttons: ["Apri cartella", "OK"],
    defaultId: 0,
    cancelId: 1,
  });

  if (after === 0) shell.showItemInFolder(file.path);
}
const ALLOWED_HOSTS = new Set([
  "mailcripty.lovable.app",
  "mailcripty.com",
  "www.mailcripty.com",
  "mailcripty.eu",
  "www.mailcripty.eu",
  "mailcripty.app",
  "www.mailcripty.app",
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

// ---- Avvio automatico con il sistema (Windows, macOS, Linux) ----------------
// Windows/macOS: API nativa di Electron.
// Linux: file .desktop nella cartella autostart (l'API nativa non è supportata).
const LINUX_AUTOSTART_DIR = path.join(os.homedir(), ".config", "autostart");
const LINUX_AUTOSTART_FILE = path.join(LINUX_AUTOSTART_DIR, "mailcripty.desktop");

function getAutoLaunch() {
  if (process.platform === "linux") {
    try {
      return fs.existsSync(LINUX_AUTOSTART_FILE);
    } catch {
      return false;
    }
  }
  try {
    return app.getLoginItemSettings().openAtLogin === true;
  } catch {
    return false;
  }
}

function setAutoLaunch(enabled) {
  if (process.platform === "linux") {
    try {
      if (enabled) {
        fs.mkdirSync(LINUX_AUTOSTART_DIR, { recursive: true });
        const exec = process.env.APPIMAGE || process.execPath;
        fs.writeFileSync(
          LINUX_AUTOSTART_FILE,
          [
            "[Desktop Entry]",
            "Type=Application",
            "Name=MailCripty",
            "Comment=Email cifrata end-to-end",
            `Exec="${exec}"`,
            "X-GNOME-Autostart-enabled=true",
            "Terminal=false",
            "",
          ].join("\n"),
          "utf8",
        );
      } else if (fs.existsSync(LINUX_AUTOSTART_FILE)) {
        fs.unlinkSync(LINUX_AUTOSTART_FILE);
      }
      return true;
    } catch {
      return false;
    }
  }
  try {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      openAsHidden: process.platform === "darwin" ? false : undefined,
      path: process.platform === "win32" ? process.execPath : undefined,
    });
    return true;
  } catch {
    return false;
  }
}

function toggleAutoLaunch(menuItem) {
  const wanted = menuItem.checked;
  const ok = setAutoLaunch(wanted);
  const actual = getAutoLaunch();
  if (!ok || actual !== wanted) {
    menuItem.checked = actual;
    dialog.showMessageBox(mainWindow ?? undefined, {
      type: "warning",
      title: "MailCripty",
      message: "Non è stato possibile cambiare l'avvio automatico.",
      detail: "Verifica i permessi del sistema e riprova.",
      buttons: ["OK"],
    });
    return;
  }
  buildMenu();
}


function windowTitle() {
  const base = `MailCripty v${app.getVersion()} — Posta cifrata end-to-end`;
  return availableVersion ? `${base} · aggiornamento ${availableVersion} disponibile` : base;
}

function refreshTitle() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setTitle(windowTitle());
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 940,
    minHeight: 620,
    title: windowTitle(),
    backgroundColor: "#060d1c",
    icon: process.platform === "win32"
      ? path.join(__dirname, "..", "build", "icon.ico")
      : path.join(__dirname, "..", "build", "icon.png"),
    autoHideMenuBar: process.platform !== "darwin",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  // La barra del titolo mostra sempre nome + versione dell'app
  mainWindow.webContents.on("page-title-updated", (event) => {
    event.preventDefault();
    if (mainWindow) mainWindow.setTitle(windowTitle());
  });

  mainWindow.loadURL(APP_URL);


  mainWindow.webContents.on("did-fail-load", (_e, code, _desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3) {
      mainWindow.loadURL(OFFLINE_PAGE);
    }
  });

  // Finestre di autorizzazione (Gmail/OAuth) restano dentro l'app,
  // gli altri link esterni si aprono nel browser di sistema
  const OAUTH_HOSTS = [
    "accounts.google.com",
    "connector-gateway.lovable.dev",
    "appleid.apple.com",
    "login.microsoftonline.com",
  ];
  const isOAuthUrl = (url) => {
    try {
      const u = new URL(url);
      return u.protocol === "https:" && OAUTH_HOSTS.includes(u.hostname);
    } catch {
      return false;
    }
  };

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url === "about:blank" || isOAuthUrl(url) || isAllowed(url)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          width: 620,
          height: 760,
          autoHideMenuBar: true,
          backgroundColor: "#060d1c",
          webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
        },
      };
    }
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
        {
          label: "Avvio con il sistema",
          type: "checkbox",
          checked: getAutoLaunch(),
          click: (menuItem) => toggleAutoLaunch(menuItem),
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
      label: availableVersion ? "Aiuto ●" : "Aiuto",
      submenu: [
        {
          label: availableVersion
            ? `Scarica MailCripty ${availableVersion}…`
            : "Controlla aggiornamenti…",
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

  if (process.platform === "win32") app.setAppUserModelId("com.mailcripty.desktop");

  app.whenReady().then(() => {
    // Sessione persistente: nessuna esecuzione di permessi non richiesti
    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
      callback(
        permission === "clipboard-read" ||
          permission === "notifications" ||
          // necessari per le passkey: Windows Hello e chiavi FIDO2 USB/NFC
          permission === "hid" ||
          permission === "usb",
      );
    });

    // Consenti l'uso di chiavi di sicurezza FIDO2 collegate via USB/HID
    session.defaultSession.setDevicePermissionHandler((details) =>
      details.deviceType === "hid" || details.deviceType === "usb",
    );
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
