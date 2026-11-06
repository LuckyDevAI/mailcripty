const { contextBridge, ipcRenderer } = require("electron");

// Ponte minimo e sicuro: nessun accesso a Node dal contenuto web.
contextBridge.exposeInMainWorld("mailcriptyDesktop", {
  isDesktop: true,
  platform: process.platform,
  version: process.versions.electron,
  // I pagamenti si fanno solo nel browser: apre mailcripty.com/piani fuori dall'app.
  openInBrowser: () => ipcRenderer.send("open-plans-in-browser"),
});
