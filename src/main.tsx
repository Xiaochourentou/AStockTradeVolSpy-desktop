import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import { App } from "./App";
import { applySavedSettings, snapshotSettings } from "@/lib/local-settings";
import { useSettings } from "@/lib/store";
import "./styles.css";

function bootStorage() {
  const desk = window.desk;
  if (!desk) return;
  const pull = () => {
    void desk.readSettings?.().then((file) => {
      if (file) applySavedSettings(file);
    });
    void desk.readKey().then((key) => {
      if (key && !useSettings.getState().dataSource.fuyaoKey) useSettings.getState().setFuyaoKey(key);
    });
  };
  if (useSettings.persist.hasHydrated()) pull();
  else useSettings.persist.onFinishHydration(pull);
  let timer = 0;
  useSettings.subscribe(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const snap = snapshotSettings();
      void desk.writeSettings?.(snap);
      void desk.saveKey(snap.dataSource.fuyaoKey);
    }, 400);
  });
}

bootStorage();

createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <Toaster position="top-center" />
  </>,
);
