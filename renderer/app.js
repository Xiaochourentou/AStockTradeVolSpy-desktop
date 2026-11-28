const cards = document.querySelector("#cards");
const asof = document.querySelector("#asof");
const warn = document.querySelector("#warn");
const files = document.querySelector("#files");
const keyInput = document.querySelector("#key");

function card(row) {
  const cls = row.pct >= 0 ? "up" : "down";
  return `<div class="card"><div>${row.name}</div><div class="${cls}" style="font-size:22px;margin-top:6px">${row.price.toFixed(2)}</div><div class="${cls}">${row.pct >= 0 ? "+" : ""}${row.pct.toFixed(2)}% · ${row.amountYi.toFixed(0)}亿</div></div>`;
}

async function refresh() {
  try {
    const board = await window.desk.quote();
    asof.textContent = `截至 ${board.asOf || "—"} · 沪深成交约 ${board.totalYi.toFixed(0)} 亿`;
    cards.innerHTML = `<div class="card"><div>沪深成交</div><div style="font-size:22px;margin-top:6px">${board.totalYi.toFixed(0)}亿</div></div>${board.indexes.map(card).join("")}`;
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
    const hour = Number(parts.find((part) => part.type === "hour").value);
    const minute = Number(parts.find((part) => part.type === "minute").value);
    const [hh, mm] = (board.asOf || "00:00").split(":").map(Number);
    const lag = hour * 60 + minute - (hh * 60 + mm);
    const session = (hour === 9 && minute >= 30) || hour === 10 || (hour === 11 && minute <= 30) || (hour >= 13 && (hour < 15 || (hour === 15 && minute === 0)));
    warn.innerHTML = session && board.asOf && lag >= 5 ? `<div class="warn">行情已超过 5 分钟没有更新，正在重新拉取。</div>` : "";
    if (session && board.asOf && lag >= 5 && staleMark !== board.asOf) {
      staleMark = board.asOf;
      window.setTimeout(() => void refresh(), 400);
    }
  } catch (err) {
    warn.innerHTML = `<div class="warn">${err instanceof Error ? err.message : "行情获取失败"}</div>`;
  }
}

document.querySelector("#keyform").addEventListener("submit", async (event) => {
  event.preventDefault();
  await window.desk.saveKey(keyInput.value);
  keyInput.value = "";
  asof.textContent = "Key 已保存在本机";
});

void window.desk.readKey().then((key) => {
  if (key) keyInput.placeholder = "已保存，输入新值可替换";
});
const daySelect = document.querySelector("#day");
const historyBox = document.querySelector("#history");
let staleMark = "";

function paintHistory(rows) {
  const last = rows[rows.length - 1];
  if (!last) {
    historyBox.innerHTML = "";
    return;
  }
  historyBox.innerHTML = (last.indexes || [])
    .map((row) => {
      const cls = row.pct >= 0 ? "up" : "down";
      return `<div class="card"><div>${row.name}</div><div class="${cls}">${row.pct >= 0 ? "+" : ""}${Number(row.pct).toFixed(2)}% · ${Number(row.amountYi).toFixed(0)}亿</div><div style="color:#6b645c;font-size:12px;margin-top:4px">${last.asOf || ""}</div></div>`;
    })
    .join("");
}

async function showDay(day) {
  if (!day) {
    historyBox.innerHTML = "";
    return;
  }
  const rows = await window.desk.readHistory(day);
  files.textContent = rows.length ? `${day} 共保留最近 ${rows.length} 条快照` : "这一天还没有快照";
  paintHistory(rows);
}

void window.desk.history().then((days) => {
  if (!days.length) {
    files.textContent = "还没有本地历史。行情刷新后会按交易日写入。";
    return;
  }
  daySelect.innerHTML = days
    .slice()
    .reverse()
    .map((day) => `<option value="${day}">${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}</option>`)
    .join("");
  void showDay(daySelect.value);
});

daySelect.addEventListener("change", () => {
  void showDay(daySelect.value);
});
void refresh();
setInterval(refresh, 20000);
