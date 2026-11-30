export {};

declare global {
  interface Window {
    desk?: {
      notify: (title: string, body: string) => Promise<boolean>;
      saveSnapshot: (snap: unknown) => Promise<boolean>;
      history: () => Promise<string[]>;
      readHistory: (day: string) => Promise<Array<Record<string, unknown>>>;
      saveKey: (key: string) => Promise<string>;
      readKey: () => Promise<string>;
    };
  }
}
