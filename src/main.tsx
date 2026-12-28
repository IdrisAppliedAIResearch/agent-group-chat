import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

// The manifest and home-screen metadata work without push notifications.
// Register only the production app shell; API requests always bypass the worker.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
      // Service workers require a secure context; the app remains usable without one.
    });
  });
}
