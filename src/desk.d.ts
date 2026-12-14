export {};

type SavedSettings = {
  push?: object;
  rules?: object;
  dataSource?: { fuyaoKey?: string };
  watchlist?: unknown[];
  fired?: object;
  inbox?: unknown[];
};

type DataDirResult = { dir: string; settings: SavedSettings | null };

declare global {
  interface Window {
    desk?: {
      notify: (title: string, body: string) => Promise<boolean>;
      saveSnapshot: (snap: unknown) => Promise<boolean>;
      history: () => Promise<string[]>;
      readHistory: (day: string) => Promise<Array<Record<string, unknown>>>;
      saveKey: (key: string) => Promise<string>;
      readKey: () => Promise<string>;
      dataDir: () => Promise<string>;
      chooseDataDir: () => Promise<DataDirResult>;
      resetDataDir: () => Promise<DataDirResult>;
      readSettings: () => Promise<SavedSettings | null>;
      writeSettings: (data: SavedSettings) => Promise<boolean>;
      httpPost: (url: string, body: unknown) => Promise<unknown>;
      httpGet: (url: string) => Promise<string>;
      readMinutes: (day: string) => Promise<Record<string, Array<{ hhmm: string; price: number; volumeDelta: number; amountDelta: number }>>>;
      writeMinutes: (
        day: string,
        data: Record<string, Array<{ hhmm: string; price: number; volumeDelta: number; amountDelta: number }>>,
      ) => Promise<boolean>;
      listMinuteDays: () => Promise<string[]>;
      readTradingDays: () => Promise<string[]>;
      writeTradingDays: (days: string[]) => Promise<boolean>;
      readKlines: () => Promise<unknown>;
      writeKlines: (data: unknown) => Promise<boolean>;
    };
  }
}
