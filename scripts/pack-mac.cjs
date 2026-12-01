const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const release = path.join(root, "release");
const version = require(path.join(root, "package.json")).version;

const opener = `#!/bin/bash
cd "$(dirname "$0")"
APP="$(ls -d *.app 2>/dev/null | head -1)"
if [ -z "$APP" ]; then
  echo "找不到应用，请确认本文件和解压出来的 App 在同一个文件夹。"
  exit 1
fi
xattr -cr "$APP"
codesign --force --deep --sign - "$APP"
open "$APP"
`;

const note = `请不要直接双击 AStockTradeVolSpy.app。
macOS 会把未签名的应用报成“已损坏，只能移到废纸篓”。

请双击「打开.command」。
如果系统拦下这个脚本，改成按住 Control 点它，选“打开”。
终端跑完后应用会自己起来。以后可以直接打开 App。
`;

function pack(dirName, zipName) {
  const dir = path.join(release, dirName);
  if (!fs.existsSync(dir)) return;
  const app = fs.readdirSync(dir).find((name) => name.endsWith(".app"));
  if (!app) return;
  const stage = path.join(release, `stage-${dirName}`);
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });
  execFileSync("ditto", [path.join(dir, app), path.join(stage, app)]);
  fs.writeFileSync(path.join(stage, "打开.command"), opener, { mode: 0o755 });
  fs.writeFileSync(path.join(stage, "请先看我.txt"), note);
  const zip = path.join(release, zipName);
  fs.rmSync(zip, { force: true });
  execFileSync("ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", stage, zip]);
  fs.rmSync(stage, { recursive: true, force: true });
  process.stdout.write(`packed ${zipName}\n`);
}

pack("mac-arm64", `AStockTradeVolSpy-${version}-arm64-mac.zip`);
pack("mac", `AStockTradeVolSpy-${version}-mac.zip`);
if (!fs.existsSync(path.join(release, `AStockTradeVolSpy-${version}-arm64-mac.zip`)) && !fs.existsSync(path.join(release, `AStockTradeVolSpy-${version}-mac.zip`))) {
  process.stderr.write("没有找到 mac 应用目录\n");
  process.exit(1);
}
