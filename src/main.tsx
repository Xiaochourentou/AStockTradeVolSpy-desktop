import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import { App } from "./App";
import { useSettings } from "@/lib/store";
import "./styles.css";

function bootKey() {
  const desk = window.desk;
  if (!desk) return;
  const apply = () => {
    void desk.readKey().then((key) => {
      if (key && !useSettings.getState().dataSource.fuyaoKey) useSettings.getState().setFuyaoKey(key);
    });
  };
  if (useSettings.persist.hasHydrated()) apply();
  else useSettings.persist.onFinishHydration(apply);
  useSettings.subscribe((state, prev) => {
    if (state.dataSource.fuyaoKey !== prev.dataSource.fuyaoKey) void desk.saveKey(state.dataSource.fuyaoKey);
  });
}

bootKey();

createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <Toaster position="top-center" />
  </>,
);
