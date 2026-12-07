// Headless smoke test of the built app at an iPhone viewport.
// Usage: node scripts/smoke-test.cjs http://127.0.0.1:4173/study-path/
const puppeteer = require("/workspace/study-path-qa/node_modules/puppeteer-core");
const fs = require("fs"), path = require("path");
const URL0 = process.argv[2] || "http://127.0.0.1:4173/study-path/";
const OUT = path.join(__dirname, "..", "test-shots"); fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: "new" });
  const report = { errors: [], checks: {} };
  for (const scheme of ["light", "dark"]) {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1");
    await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
    p.on("console", (m) => { if (["error", "warning"].includes(m.type())) report.errors.push(`${scheme}: ${m.text().slice(0, 300)}`); });
    p.on("pageerror", (e) => report.errors.push(`${scheme} PAGEERROR ${e.message}`));
    p.on("requestfailed", (r) => { if (!r.url().includes("favicon")) report.errors.push(`${scheme} REQFAIL ${r.url()} ${r.failure()?.errorText}`); });
    p.on("dialog", (d) => d.accept());
    p.on("response", (r) => { if (r.status() >= 400) report.errors.push(`${scheme} HTTP ${r.status()} ${r.url()}`); });
    await p.goto(URL0, { waitUntil: "networkidle0" });
    await wait(1500);
    const c = (report.checks[scheme] = {});
    c.title = await p.title();
    c.overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    c.bg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    c.subjects = await p.evaluate(() => [...document.querySelectorAll("button")].map((b) => b.textContent).filter((t) => / lessons$/.test(t)).length);
    await p.screenshot({ path: `${OUT}/${scheme}-home.png` });
    await p.screenshot({ path: `${OUT}/${scheme}-home-full.png`, fullPage: true });
    // service worker
    c.swReady = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
    await p.reload({ waitUntil: "networkidle0" }); await wait(800);
    c.swControlling = await p.evaluate(() => !!navigator.serviceWorker.controller);
    c.manifest = await p.evaluate(async () => { const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json(); return `${m.name}|${m.display}|${m.icons.length}`; });
    const clk = (t) => p.evaluate((t) => { const el = [...document.querySelectorAll("button")].find((e) => !e.disabled && (e.textContent.trim().startsWith(t) || e.getAttribute("aria-label") === t)); if (el) el.click(); return !!el; }, t);
    // Business subject + degree map
    c.openBiz = await clk("Business (MBA)"); await wait(2500);
    c.degreeMap = await p.evaluate(() => document.body.textContent.includes("Your degree map"));
    await p.screenshot({ path: `${OUT}/${scheme}-business.png` });
    // DSCR calculator via home shortcut
    await clk("Back"); await wait(500);
    await clk("DSCR calculator"); await wait(600);
    for (let i = 0; i < 4; i++) { if (await p.evaluate(() => !!document.querySelector("input[type=range]"))) break; await clk("Continue"); await wait(600); }
    await p.evaluate(() => { const i = document.querySelectorAll("input[type=range]")[0]; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "300000"); i.dispatchEvent(new Event("input", { bubbles: true })); });
    await wait(700);
    c.dscr300k = await p.evaluate(() => [...document.querySelectorAll("[role=status]")].map((e) => e.textContent).join(" "));
    await p.screenshot({ path: `${OUT}/${scheme}-dscr.png` });
    c.overflowDscr = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    // complete a lesson: go home, open first Calculus lesson, click through cards and quiz
    await clk("Close"); await clk("Back"); await wait(400);
    await p.goto(URL0, { waitUntil: "networkidle0" }); await wait(800);
    await clk("Calculus"); await wait(600);
    await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((el) => /cards ·/.test(el.textContent)); b && b.click(); }); await wait(500);
    for (let i = 0; i < 10; i++) { if (await clk("Start quick check")) break; await clk("Continue"); await wait(350); }
    await wait(500);
    for (let q = 0; q < 8; q++) {
      if (await p.evaluate(() => document.body.textContent.includes("complete"))) break;
      await p.evaluate(() => {
        const inp = document.querySelector("input:not([type=range]):not([type=file])");
        if (inp) { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(inp, "x"); inp.dispatchEvent(new Event("input", { bubbles: true })); }
        const opts = [...document.querySelectorAll("button")].filter((b) => !b.disabled && b.getAttribute("data-opt") !== null);
        if (opts[0]) opts[0].click();
      });
      // fall back: click first answer-looking button
      await p.evaluate(() => { const bs = [...document.querySelectorAll("button")].filter((b) => !b.disabled && b.offsetHeight >= 52 && !/Check|Continue|Next|See results/.test(b.textContent)); if (bs[0]) bs[0].click(); });
      await wait(250);
      for (const t of ["Check", "Next question", "See results", "Continue"]) { if (await clk(t)) { await wait(400); } }
    }
    await wait(1200);
    await p.screenshot({ path: `${OUT}/${scheme}-result.png` });
    c.savedKeys = await p.evaluate(() => Object.keys(localStorage));
    c.savedDone = await p.evaluate(() => { try { const k = Object.keys(localStorage).find((k) => k.startsWith("tutor-study-path")); return k ? Object.keys(JSON.parse(localStorage.getItem(k)).done || {}) : []; } catch (e) { return "parse-fail"; } });
    // export
    await p.goto(URL0, { waitUntil: "networkidle0" }); await wait(800);
    const cdp = await p.createCDPSession();
    const dl = fs.mkdtempSync("/tmp/spdl-");
    await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl }).catch(() => cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: dl }));
    c.exportClicked = await clk("⬆︎ Export progress"); await wait(1500);
    const files = fs.readdirSync(dl);
    c.exportFile = files[0] || null;
    if (files[0]) { const j = JSON.parse(fs.readFileSync(path.join(dl, files[0]), "utf8")); c.exportDone = Object.keys(j.progress.done); }
    // import a crafted backup
    const bk = path.join(dl, "import.json");
    fs.writeFileSync(bk, JSON.stringify({ app: "study-path", version: 1, progress: { done: { "chem-atoms": true, "bio-cells": true }, score: {}, missed: {}, box: {}, due: {}, days: [] } }));
    const inp = await p.$("input[type=file]"); await inp.uploadFile(bk); await wait(1200);
    c.importMsg = await p.evaluate(() => [...document.querySelectorAll("[role=status]")].map((e) => e.textContent).join(" "));
    c.importSaved = await p.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.startsWith("tutor-study-path")); return Object.keys(JSON.parse(localStorage.getItem(k)).done || {}); });
    await p.screenshot({ path: `${OUT}/${scheme}-backup.png`, fullPage: true });
    // offline
    await p.setOfflineMode(true);
    await p.reload({ waitUntil: "load" }); await wait(1500);
    c.offlineLoads = await p.evaluate(() => document.body.textContent.includes("Subjects") || document.body.textContent.includes("SUBJECTS"));
    c.offlineBiz = await clk("Business (MBA)"); await wait(800);
    c.offlineBizMap = await p.evaluate(() => document.body.textContent.includes("Your degree map"));
    await p.setOfflineMode(false);
    await ctx.close();
  }
  report.errors = report.errors.filter((e) => !/REQFAIL .* net::ERR_INTERNET_DISCONNECTED/.test(e));
  console.log(JSON.stringify(report, null, 1));
  await b.close();
})();
