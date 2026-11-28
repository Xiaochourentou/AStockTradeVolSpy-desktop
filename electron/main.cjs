const { app, BrowserWindow, ipcMain, Notification, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const { loadBoard } = require("./market.cjs");

const DOWNLOADS = {
  win: "https://github.com/Xiaochourentou/AStockTradeVolSpy-desktop/releases/latest",
  mac: "https://github.com/Xiaochourentou/AStockTradeVolSpy-desktop/releases/latest",
};

function historyDir() {
  const dir = path.join(app.getPath("userData"), "history");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function configPath() {
  return path.join(app.getPath("userData"), "config.json");
}

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(configPath(), "utf8"));
  } catch {
    return { fuyaoKey: "" };
  }
}

function writeConfig(patch) {
  const next = { ...readConfig(), ...patch };
  fs.writeFileSync(configPath(), JSON.stringify(next, null, 2));
  return next;
}

function stampDay() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .replace(/-/g, "");
}

let lastAlert = "";

function saveSnapshot(board) {
  const file = path.join(historyDir(), `${stampDay()}.jsonl`);
  fs.appendFileSync(file, `${JSON.stringify(board)}\n`);
}

function maybeNotify(board) {
  const sh = board.indexes.find((row) => row.symbol === "sh000001");
  if (!sh || Math.abs(sh.pct) < 1.5) return;
  const key = `${stampDay()}-${sh.pct > 0 ? "up" : "down"}-${Math.round(sh.pct)}`;
  if (key === lastAlert) return;
  lastAlert = key;
  if (!Notification.isSupported()) return;
  new Notification({
    title: `上证 ${sh.pct >= 0 ? "+" : ""}${sh.pct.toFixed(2)}%`,
    body: `两市成交约 ${board.totalYi.toFixed(0)} 亿，截至 ${board.asOf || "最新"}`,
  }).show();
}

function createWindow() {
  const win = new BrowserWindow({
    width: 920,
    height: 680,
    title: "A股量能盯盘",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, "../renderer/index.html"));
}

app.whenReady().then(() => {
  ipcMain.handle("quote", async () => {
    const board = await loadBoard();
    saveSnapshot(board);
    maybeNotify(board);
    return board;
  });
  ipcMain.handle("history", async () => {
    const dir = historyDir();
    return fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".jsonl"))
      .sort()
      .slice(-20)
      .map((name) => name.replace(/\.jsonl$/, ""));
  });
  ipcMain.handle("read-history", async (_event, day) => {
    const name = String(day || "").replace(/[^\d]/g, "");
    if (!/^\d{8}$/.test(name)) return [];
    const file = path.join(historyDir(), `${name}.jsonl`);
    if (!fs.existsSync(file)) return [];
    return fs
      .readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .slice(-8)
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  });
  ipcMain.handle("read-key", async () => readConfig().fuyaoKey || "");
  ipcMain.handle("save-key", async (_event, key) => writeConfig({ fuyaoKey: String(key || "").trim() }).fuyaoKey);
  ipcMain.handle("downloads", async () => DOWNLOADS);
  ipcMain.handle("open-download", async () => {
    await shell.openExternal(DOWNLOADS.win);
  });
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
