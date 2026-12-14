import { probeFuyaoKey, searchTickers } from "./fuyao";
import type { MarketScope } from "./scopes";
import { fetchReplayTape, fetchStockTape, fetchTape, fetchWatchBoard, listReplayDates } from "./tencent";
import { fetchBoardSeries } from "./board";

export async function getMarketTape(args?: {
  data?: { scope?: MarketScope; date?: string; fresh?: boolean; fuyaoKey?: string };
}) {
  const data = args?.data ?? {};
  const scope = data.scope ?? "overview";
  const fresh = data.fresh === true;
  const key = data.fuyaoKey ?? "";
  if (data.date) return fetchReplayTape(scope, data.date, fresh, key);
  return fetchTape(scope, fresh, key);
}

export function getReplayDates() {
  return listReplayDates();
}

export function getIndexBoard() {
  return fetchBoardSeries();
}

export function testFuyaoKey(args: { data: { fuyaoKey?: string } }) {
  return probeFuyaoKey(args.data.fuyaoKey ?? "");
}

export function searchStocks(args: { data: { q: string; fuyaoKey?: string } }) {
  return searchTickers(args.data.q, (args.data.fuyaoKey ?? "").trim());
}

export function getWatchBoard(args: { data: { symbols: string[]; fuyaoKey?: string } }) {
  return fetchWatchBoard(args.data.symbols, (args.data.fuyaoKey ?? "").trim());
}

export function getStockTape(args: { data: { symbol: string; name?: string; fresh?: boolean; fuyaoKey?: string; date?: string } }) {
  return fetchStockTape(
    args.data.symbol,
    args.data.name ?? "",
    args.data.fresh === true,
    (args.data.fuyaoKey ?? "").trim(),
    args.data.date ?? "",
  );
}
