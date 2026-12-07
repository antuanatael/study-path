import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** Emits sw.js with a precache list of every built file, so the app works fully offline. */
function serviceWorker(): Plugin {
  let outDir = "dist";
  return {
    name: "study-path-sw",
    apply: "build",
    configResolved(c) { outDir = c.build.outDir; },
    generateBundle(_opts, bundle) {
      const files = new Set<string>(Object.keys(bundle));
      const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.add(relative("public", p).split("\\").join("/")); } };
      walk("public");
      files.add("index.html");
      const list = ["./", ...[...files].filter((f) => !f.endsWith(".map")).sort().map((f) => `./${f}`)];
      const version = `study-path-${Date.now().toString(36)}`;
      const source = `/* Study Path service worker (generated) */
const CACHE = ${JSON.stringify(version)};
const ASSETS = ${JSON.stringify(list, null, 2)};
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("study-path-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    // Network first for the page so updates arrive; fall back to the cached shell offline.
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copy)); return res; }).catch(() => caches.match("./index.html", { ignoreSearch: true }).then((r) => r || caches.match("./"))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
`;
      this.emitFile({ type: "asset", fileName: "sw.js", source });
      void outDir;
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), serviceWorker()],
  build: { outDir: "dist", sourcemap: false, chunkSizeWarningLimit: 1200 },
});
