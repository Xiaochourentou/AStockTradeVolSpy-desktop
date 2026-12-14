const { app, BrowserWindow, dialog, ipcMain, Notification, shell } = require("electron");
const fs = require("fs");
const http = require("http");
const path = require("path");

function pointerPath() {
  return path.join(app.getPath("userData"), "data-dir.json");
}

function defaultRoot() {
  return app.getPath("userData");
}

function readDataRoot() {
  try {
    const saved = JSON.parse(fs.readFileSync(pointerPath(), "utf8")).dir;
    if (typeof saved === "string" && saved && fs.existsSync(saved) && fs.statSync(saved).isDirectory()) {
      return path.resolve(saved);
    }
  } catch {
    /* use the default profile directory */
  }
  return defaultRoot();
}

function copyFiles(fromDir, toDir) {
  if (!fs.existsSync(fromDir)) return;
  const from = path.resolve(fromDir);
  const to = path.resolve(toDir);
  if (from === to) return;
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    const src = path.join(from, name);
    const dest = path.join(to, name);
    if (!fs.statSync(src).isFile() || fs.existsSync(dest)) continue;
    fs.copyFileSync(src, dest);
  }
}

function adoptRoot(next) {
  const resolved = path.resolve(String(next || ""));
  fs.mkdirSync(resolved, { recursive: true });
  const probe = path.join(resolved, ".write-test");
  fs.writeFileSync(probe, "ok");
  fs.unlinkSync(probe);
  const prev = readDataRoot();
  if (path.resolve(prev) !== resolved) {
    const prevConfig = path.join(prev, "config.json");
    const nextConfig = path.join(resolved, "config.json");
    if (fs.existsSync(prevConfig) && !fs.existsSync(nextConfig)) fs.copyFileSync(prevConfig, nextConfig);
    const prevSettings = path.join(prev, "settings.json");
    const nextSettings = path.join(resolved, "settings.json");
    if (fs.existsSync(prevSettings) && !fs.existsSync(nextSettings)) fs.copyFileSync(prevSettings, nextSettings);
    copyFiles(path.join(prev, "history"), path.join(resolved, "history"));
    copyFiles(path.join(prev, "minutes"), path.join(resolved, "minutes"));
    copyFiles(path.join(prev, "klines"), path.join(resolved, "klines"));
    const prevDays = path.join(prev, "trading-days.json");
    const nextDays = path.join(resolved, "trading-days.json");
    if (fs.existsSync(prevDays) && !fs.existsSync(nextDays)) fs.copyFileSync(prevDays, nextDays);
  }
  if (resolved === path.resolve(defaultRoot())) {
    try {
      fs.unlinkSync(pointerPath());
    } catch {
      /* already default */
    }
  } else {
    fs.mkdirSync(defaultRoot(), { recursive: true });
    fs.writeFileSync(pointerPath(), JSON.stringify({ dir: resolved }, null, 2));
  }
  return resolved;
}

function readSettingsFile() {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(readDataRoot(), "settings.json"), "utf8"));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function historyDir() {
  const dir = path.join(readDataRoot(), "history");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function configPath() {
  const root = readDataRoot();
  fs.mkdirSync(root, { recursive: true });
  return path.join(root, "config.json");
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

const WECHAT_QR =
  "https://wxpusher.zjiecode.com/api/qrcode/RwjGLMOPTYp35zSYQr0HxbCPrV9eU0wKVBXU1D5VVtya0cQXEJWPjqBdW3gKLifS.jpg";

function startStatic() {
  const root = path.resolve(__dirname, "../dist");
  const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url || "/", "http://127.0.0.1");
    if (requestUrl.pathname === "/api/bind/wechat-qr") {
      fetch(WECHAT_QR)
        .then(async (upstream) => {
          if (!upstream.ok) {
            res.writeHead(502);
            res.end("qr unavailable");
            return;
          }
          const buf = Buffer.from(await upstream.arrayBuffer());
          res.writeHead(200, {
            "Content-Type": upstream.headers.get("content-type") || "image/jpeg",
            "Cache-Control": "no-store",
          });
          res.end(buf);
        })
        .catch(() => {
          res.writeHead(502);
          res.end("qr unavailable");
        });
      return;
    }
    let rel = "/index.html";
    try {
      rel = decodeURIComponent(requestUrl.pathname);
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

app.whenReady().then(async () => {
  ipcMain.handle("notify", async (_event, title, body) => {
    if (!Notification.isSupported()) return false;
    new Notification({ title: String(title).slice(0, 80), body: String(body).slice(0, 240) }).show();
    return true;
  });
  ipcMain.handle("save-snapshot", async (_event, snap) => {
    saveSnapshot(snap);
    return true;
  });
  ipcMain.handle("data-dir", async () => readDataRoot());
  ipcMain.handle("choose-data-dir", async () => {
    const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const picked = await dialog.showOpenDialog(win, {
      title: "选择本地数据目录",
      defaultPath: readDataRoot(),
      properties: ["openDirectory", "createDirectory"],
    });
    if (picked.canceled || !picked.filePaths[0]) return { dir: readDataRoot(), settings: readSettingsFile() };
    const dir = adoptRoot(picked.filePaths[0]);
    return { dir, settings: readSettingsFile() };
  });
  ipcMain.handle("reset-data-dir", async () => {
    const dir = adoptRoot(defaultRoot());
    return { dir, settings: readSettingsFile() };
  });
  ipcMain.handle("read-settings", async () => readSettingsFile());
  ipcMain.handle("write-settings", async (_event, data) => {
    if (!data || typeof data !== "object") return false;
    const root = readDataRoot();
    fs.mkdirSync(root, { recursive: true });
    fs.writeFileSync(path.join(root, "settings.json"), JSON.stringify(data, null, 2));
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
  ipcMain.handle("http-post", async (_event, url, body) => {
    const target = String(url || "");
    const allowed = ["https://q.qq.com/", "https://bots.qq.com/", "https://api.sgroup.qq.com/", "https://api.bot.qq.com/", "https://wxpusher.zjiecode.com/"];
    if (!allowed.some((prefix) => target.startsWith(prefix))) throw new Error("地址不允许");
    const res = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 160)}`);
    return JSON.parse(text);
  });
  const MARKET_HOSTS = new Set([
    "qt.gtimg.cn",
    "proxy.finance.qq.com",
    "web.ifzq.gtimg.cn",
    "ifzq.gtimg.cn",
    "quotes.sina.cn",
    "finance.sina.com.cn",
    "d.10jqka.com.cn",
    "q.10jqka.com.cn",
  ]);
  ipcMain.handle("http-get", async (_event, url) => {
    let target;
    try {
      target = new URL(String(url || ""));
    } catch {
      throw new Error("地址无效");
    }
    if (target.protocol !== "https:" || !MARKET_HOSTS.has(target.hostname)) throw new Error("地址不允许");
    const res = await fetch(target, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        Referer: "https://finance.qq.com/",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const ctype = res.headers.get("content-type") || "";
    if (/gbk|gb2312|gb18030/i.test(ctype)) return new TextDecoder("gb18030").decode(buf);
    return buf.toString("utf8");
  });
  ipcMain.handle("read-minutes", async (_event, day) => {
    const name = String(day || "").replace(/[^\d]/g, "");
    if (!/^\d{8}$/.test(name)) return {};
    try {
      return JSON.parse(fs.readFileSync(path.join(readDataRoot(), "minutes", `${name}.json`), "utf8"));
    } catch {
      return {};
    }
  });
  ipcMain.handle("write-minutes", async (_event, day, data) => {
    const name = String(day || "").replace(/[^\d]/g, "");
    if (!/^\d{8}$/.test(name) || !data || typeof data !== "object") return false;
    const file = path.join(readDataRoot(), "minutes", `${name}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
    return true;
  });
  ipcMain.handle("list-minute-days", async () => {
    try {
      return fs
        .readdirSync(path.join(readDataRoot(), "minutes"))
        .map((name) => name.replace(/\.json$/i, ""))
        .filter((name) => /^\d{8}$/.test(name))
        .sort();
    } catch {
      return [];
    }
  });
  ipcMain.handle("read-trading-days", async () => {
    try {
      const days = JSON.parse(fs.readFileSync(path.join(readDataRoot(), "trading-days.json"), "utf8"));
      return Array.isArray(days) ? days.filter((day) => /^\d{8}$/.test(String(day))) : [];
    } catch {
      return [];
    }
  });
  ipcMain.handle("write-trading-days", async (_event, days) => {
    if (!Array.isArray(days)) return false;
    const clean = [...new Set(days.map((day) => String(day)))].filter((day) => /^\d{8}$/.test(day)).sort();
    fs.mkdirSync(readDataRoot(), { recursive: true });
    fs.writeFileSync(path.join(readDataRoot(), "trading-days.json"), JSON.stringify(clean));
    return true;
  });
  ipcMain.handle("read-klines", async () => {
    try {
      return JSON.parse(fs.readFileSync(path.join(readDataRoot(), "klines", "board.json"), "utf8"));
    } catch {
      return null;
    }
  });
  ipcMain.handle("write-klines", async (_event, data) => {
    if (!data || typeof data !== "object") return false;
    const file = path.join(readDataRoot(), "klines", "board.json");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
    return true;
  });
  await createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) void createWindow();
});
