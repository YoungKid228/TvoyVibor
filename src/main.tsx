import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

declare const __BUILD_VERSION__: string;

/* Регистрируем SW с version-запросом: GitHub Pages кэширует /sw.js на 10 минут,
   из-за чего старый SW мог продолжать отдавать сборку без глифов. */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(
        `${import.meta.env.BASE_URL}sw.js?v=${encodeURIComponent(__BUILD_VERSION__)}`,
        { scope: import.meta.env.BASE_URL },
      )
      .catch(() => {});
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
