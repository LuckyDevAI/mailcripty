const { contextBridge, ipcRenderer } = require("electron");

// Ponte minimo e sicuro: nessun accesso a Node dal contenuto web.
contextBridge.exposeInMainWorld("mailcriptyDesktop", {
  isDesktop: true,
  platform: process.platform,
  version: process.versions.electron,
  // I pagamenti si fanno solo nel browser: apre mailcripty.com/piani fuori dall'app.
  mailImport: {
    choose: (ownerId) => ipcRenderer.invoke("mail-import:choose", { ownerId }),
    browseNext: () => ipcRenderer.invoke("mail-import:browse-next"),
    browseRead: (hash, offset, length) => ipcRenderer.invoke("mail-import:browse-read", { hash, offset, length }),
    next: () => ipcRenderer.invoke("mail-import:next"),
    read: (hash, offset, length) => ipcRenderer.invoke("mail-import:read", { hash, offset, length }),
    ack: (hash) => ipcRenderer.invoke("mail-import:ack", { hash }),
    close: () => ipcRenderer.invoke("mail-import:close"),
  },
  openInBrowser: () => ipcRenderer.send("open-plans-in-browser"),
});
