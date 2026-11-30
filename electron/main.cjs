const { app, BrowserWindow, ipcMain, Notification, shell } = require("electron");
const fs = require("fs");
const http = require("http");
const path = require("path");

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

function saveSnapshot(snap) {
  if (!snap || typeof snap !== "object") return;
  const file = path.join(historyDir(), `${stampDay()}.jsonl`);
  fs.appendFileSync(file, `${JSON.stringify(snap)}\n`);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".map": "application/json",
};

function startStatic() {
  const root = path.resolve(__dirname, "../dist");
  const server = http.createServer((req, res) => {
    let rel = "/index.html";
    try {
      rel = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
    } catch {
      rel = "/index.html";
    }
    if (rel === "/") rel = "/index.html";
    const file = path.resolve(root, `.${rel}`);
    const inside = file === root || file.startsWith(root + path.sep);
    const send = (target, status = 200) => {
      fs.readFile(target, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("not found");
          return;
        }
        res.writeHead(status, { "Content-Type": MIME[path.extname(target).toLowerCase()] || "application/octet-stream" });
        res.end(data);
      });
    };
    if (!inside || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      send(path.join(root, "index.html"));
      return;
    }
    send(file);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve(`http://127.0.0.1:${addr.port}/`);
    });
  });
}

async function createWindow() {
  const url = await startStatic();
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    title: "A股量能盯盘",
    backgroundColor: "#f3efe4",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
    },
  });
  win.webContents.setBackgroundThrottling(false);
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https?:/i.test(target)) void shell.openExternal(target);
    return { action: "deny" };
  });
  await win.loadURL(url);
}

app.whenReady().then(() => {
  ipcMain.handle("notify", async (_event, title, body) => {
    if (!Notification.isSupported()) return false;
    new Notification({ title: String(title).slice(0, 80), body: String(body).slice(0, 240) }).show();
    return true;
  });
  ipcMain.handle("save-snapshot", async (_event, snap) => {
    saveSnapshot(snap);
    return true;
  });
  ipcMain.handle("history", async () => {
    return fs
      .readdirSync(historyDir())
      .filter((name) => name.endsWith(".jsonl"))
      .sort()
      .slice(-40)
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
      .slice(-12)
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
  await createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) void createWindow();
});
