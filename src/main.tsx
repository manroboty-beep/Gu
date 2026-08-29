import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

/* تسجيل Service Worker للعمل دون اتصال (PWA) — في بيئة الإنتاج فقط */
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* بيئات المعاينة قد تمنع التسجيل — التطبيق يعمل طبيعيًا */
    });
  });
}
