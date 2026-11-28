const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desk", {
  quote: () => ipcRenderer.invoke("quote"),
  history: () => ipcRenderer.invoke("history"),
  readHistory: (day) => ipcRenderer.invoke("read-history", day),
  saveKey: (key) => ipcRenderer.invoke("save-key", key),
  readKey: () => ipcRenderer.invoke("read-key"),
  downloads: () => ipcRenderer.invoke("downloads"),
});
