import { useSettings } from "@/lib/store";
import { fillBoardRules, type BoardRules } from "@/lib/market/board";

export function snapshotSettings() {
  const state = useSettings.getState();
  return {
    push: state.push,
    rules: state.rules,
    dataSource: state.dataSource,
    watchlist: state.watchlist,
    boardRules: state.boardRules,
    fired: state.fired,
    inbox: state.inbox,
  };
}

export function applySavedSettings(file: unknown) {
  if (!file || typeof file !== "object") return;
  const data = file as {
    push?: object;
    rules?: object;
    dataSource?: { fuyaoKey?: string };
    watchlist?: unknown[];
    boardRules?: BoardRules;
    fired?: object;
    inbox?: unknown[];
  };
  useSettings.setState((state) => ({
    push: data.push ? { ...state.push, ...data.push } : state.push,
    rules: data.rules ? { ...state.rules, ...data.rules } : state.rules,
    dataSource: data.dataSource ? { ...state.dataSource, ...data.dataSource } : state.dataSource,
    watchlist: Array.isArray(data.watchlist) ? (data.watchlist as typeof state.watchlist) : state.watchlist,
    boardRules: data.boardRules ? fillBoardRules(data.boardRules) : state.boardRules,
    fired: data.fired ? { ...state.fired, ...(data.fired as typeof state.fired) } : state.fired,
    inbox: Array.isArray(data.inbox) ? (data.inbox as typeof state.inbox) : state.inbox,
  }));
}
