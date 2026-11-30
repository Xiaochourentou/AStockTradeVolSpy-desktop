const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desk", {
  notify: (title, body) => ipcRenderer.invoke("notify", String(title || ""), String(body || "")),
  saveSnapshot: (snap) => ipcRenderer.invoke("save-snapshot", snap),
  history: () => ipcRenderer.invoke("history"),
  readHistory: (day) => ipcRenderer.invoke("read-history", day),
  saveKey: (key) => ipcRenderer.invoke("save-key", key),
  readKey: () => ipcRenderer.invoke("read-key"),
});
