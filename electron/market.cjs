const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";

const INDEXES = [
  ["sh000001", "上证"],
  ["sz399001", "深证"],
  ["sz399006", "创业板"],
  ["sh000688", "科创50"],
];

function decode(buf) {
  try {
    return new TextDecoder("gb18030").decode(buf);
  } catch {
    return new TextDecoder("utf-8").decode(buf);
  }
}

async function getText(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Referer: "https://finance.qq.com/" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return decode(await res.arrayBuffer());
}

function parseQuotes(body) {
  const map = new Map();
  for (const chunk of body.split("v_")) {
    const eq = chunk.indexOf("=");
    if (eq < 0) continue;
    const symbol = chunk.slice(0, eq).trim();
    const q1 = chunk.indexOf('"', eq);
    const q2 = chunk.indexOf('"', q1 + 1);
    if (q1 < 0 || q2 < 0) continue;
    const fields = chunk.slice(q1 + 1, q2).split("~");
    if (fields.length < 38) continue;
    map.set(symbol, {
      name: fields[1],
      price: Number(fields[3]) || 0,
      prevClose: Number(fields[4]) || 0,
      pct: Number(fields[32]) || 0,
      amountYi: (Number(fields[37]) || 0) / 10000,
    });
  }
  return map;
}

async function minuteAmount(symbol) {
  const text = await getText(`https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=${symbol}`);
  const payload = JSON.parse(text);
  const rows = payload.data?.[symbol]?.data?.data ?? [];
  let prev = 0;
  let total = 0;
  let last = "";
  for (const row of rows) {
    const parts = String(row).trim().split(/\s+/);
    const amt = Number(parts[3]) || 0;
    if (amt > prev) {
      total += amt - prev;
      prev = amt;
    }
    if (Number(parts[1]) > 0) last = String(parts[0]).padStart(4, "0");
  }
  return { amountYi: total / 1e8, hhmm: last };
}

async function loadBoard() {
  const body = await getText(`https://qt.gtimg.cn/q=${INDEXES.map((row) => row[0]).join(",")}`);
  const quotes = parseQuotes(body);
  const minutes = await Promise.all(INDEXES.slice(0, 2).map(async ([symbol]) => [symbol, await minuteAmount(symbol).catch(() => ({ amountYi: 0, hhmm: "" }))]));
  const minuteMap = new Map(minutes);
  const indexes = INDEXES.map(([symbol, fallback]) => {
    const quote = quotes.get(symbol);
    return {
      symbol,
      name: quote?.name || fallback,
      price: quote?.price ?? 0,
      pct: quote?.pct ?? 0,
      amountYi: quote?.amountYi || minuteMap.get(symbol)?.amountYi || 0,
    };
  });
  const total = (indexes[0]?.amountYi ?? 0) + (indexes[1]?.amountYi ?? 0);
  const asOf = minuteMap.get("sh000001")?.hhmm ?? "";
  return {
    at: Date.now(),
    asOf: asOf ? `${asOf.slice(0, 2)}:${asOf.slice(2)}` : "",
    totalYi: total,
    indexes,
  };
}

module.exports = { loadBoard };
