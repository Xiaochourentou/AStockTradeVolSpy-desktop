const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desk", {
  notify: (title, body) => ipcRenderer.invoke("notify", String(title || ""), String(body || "")),
  saveSnapshot: (snap) => ipcRenderer.invoke("save-snapshot", snap),
  history: () => ipcRenderer.invoke("history"),
  readHistory: (day) => ipcRenderer.invoke("read-history", day),
  saveKey: (key) => ipcRenderer.invoke("save-key", key),
  readKey: () => ipcRenderer.invoke("read-key"),
  dataDir: () => ipcRenderer.invoke("data-dir"),
  chooseDataDir: () => ipcRenderer.invoke("choose-data-dir"),
  resetDataDir: () => ipcRenderer.invoke("reset-data-dir"),
  readSettings: () => ipcRenderer.invoke("read-settings"),
  writeSettings: (data) => ipcRenderer.invoke("write-settings", data),
  httpPost: (url, body) => ipcRenderer.invoke("http-post", String(url || ""), body),
  httpGet: (url) => ipcRenderer.invoke("http-get", String(url || "")),
  readMinutes: (day) => ipcRenderer.invoke("read-minutes", day),
  writeMinutes: (day, data) => ipcRenderer.invoke("write-minutes", day, data),
  listMinuteDays: () => ipcRenderer.invoke("list-minute-days"),
  readTradingDays: () => ipcRenderer.invoke("read-trading-days"),
  writeTradingDays: (days) => ipcRenderer.invoke("write-trading-days", days),
  readKlines: () => ipcRenderer.invoke("read-klines"),
  writeKlines: (data) => ipcRenderer.invoke("write-klines", data),
});
