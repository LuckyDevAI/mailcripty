const { contextBridge } = require("electron");

// Ponte minimo e sicuro: nessun accesso a Node dal contenuto web.
contextBridge.exposeInMainWorld("mailcriptyDesktop", {
  isDesktop: true,
  platform: process.platform,
  version: process.versions.electron,
});
