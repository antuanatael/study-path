import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { Page } from "./kit";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page>
      <App />
    </Page>
  </StrictMode>,
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => { /* offline support unavailable */ });
  });
}
