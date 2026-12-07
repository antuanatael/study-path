// Lyla section smoke test at iPhone size. Usage: node scripts/lyla-test.cjs URL
const puppeteer = require("/workspace/study-path-qa/node_modules/puppeteer-core");
const fs = require("fs"), path = require("path");
const URL0 = process.argv[2] || "http://127.0.0.1:4173/study-path/";
const OUT = path.join(__dirname, "..", "test-shots", "lyla"); fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: "new" });
  const report = { errors: [], checks: {} };
  for (const scheme of ["light", "dark"]) {
    const ctx = await b.createBrowserContext();
    const p = await ctx.newPage();
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
    const E = (s) => report.errors.push(`${scheme}: ${s}`);
    p.on("console", (m) => { if (["error", "warning"].includes(m.type())) E(m.text().slice(0, 300)); });
    p.on("pageerror", (e) => E("PAGEERROR " + e.message));
    p.on("response", (r) => { if (r.status() >= 400) E(`HTTP ${r.status()} ${r.url()}`); });
    p.on("dialog", (d) => d.accept());
    const c = (report.checks[scheme] = {});
    const ov = async (name) => { if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.body.scrollWidth > innerWidth + 1)) E("OVERFLOW " + name); };
    const clk = (t) => p.evaluate((t) => { const el = [...document.querySelectorAll("button")].find((e) => !e.disabled && (e.textContent.includes(t) || e.getAttribute("aria-label") === t)); if (el) el.click(); return !!el; }, t);
    const txt = () => p.evaluate(() => document.body.textContent);
    const shot = async (n, full = false) => { await p.screenshot({ path: `${OUT}/${scheme}-${n}.png`, fullPage: full }); await ov(n); };
    await p.goto(URL0, { waitUntil: "networkidle0" }); await wait(1200);
    await shot("00-antua-home");
    c.openLyla = await clk("👑 Lyla"); await wait(900);
    c.lylaHome = (await txt()).includes("Hi, Lyla!");
    await shot("01-lyla-home", true);
    // open first lesson
    await p.evaluate(() => { const el = [...document.querySelectorAll("button")].find((e) => e.textContent.includes("Short a: The Princess's Cat")); el && el.click(); }); await wait(600);
    const stepsSeen = [];
    for (let s = 0; s < 9; s++) {
      const t = await txt();
      const label = await p.evaluate(() => { const el = [...document.querySelectorAll(".lyla-root div")].find((d) => d.children.length === 0 && d.style.borderRadius === "999px" && /^(Today I can|For grown-ups|Play time|Hands-on fun|Quick check)/.test(d.textContent.trim())); return el ? el.textContent.trim() : null; });
      const hasExit = await p.evaluate(() => !!document.querySelector('button[aria-label="Close lesson"]'));
      if (!hasExit) stepsSeen.push("NO LESSON VIEW");
      stepsSeen.push(label);
      await shot(`02-lesson1-step${s}`);
      // try activities: click options until solved
      if (label === "Play time") {
        const prompt = await p.evaluate(() => { const el = [...document.querySelectorAll("div")].find((d) => d.style.textAlign === "center" && d.style.fontWeight === "900" && d.children.length === 0); return el ? el.textContent : ""; });
        if (/^Tap each/.test(prompt)) {
          await p.evaluate(() => { [...document.querySelectorAll("button[aria-label^='item']")].forEach((b) => b.click()); });
        } else if (/Match/.test(prompt)) {
          // brute force: try each left with each right
          const n = await p.evaluate(() => document.querySelectorAll(".lyla-root button.ly-tap").length);
          outer: for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
            await p.evaluate((i, j) => { const cols = [...document.querySelectorAll(".lyla-root div")].filter((d) => d.style.flexDirection === "column" && d.style.flex === "1 1 0%"); if (cols.length < 2) return; const L = cols[0].querySelectorAll("button"), R = cols[cols.length - 1].querySelectorAll("button"); if (L[i] && !L[i].disabled) L[i].click(); if (R[j] && !R[j].disabled) R[j].click(); }, i, j);
            await wait(80);
            if ((await txt()).includes("You did it!")) break outer;
          }
          void n;
        } else if (/order/.test(prompt)) {
          for (let k = 0; k < 6; k++) { await p.evaluate(() => { const tiles = [...document.querySelectorAll(".lyla-root button.ly-tap")].filter((b) => !b.disabled && b.offsetHeight >= 70 && b.offsetHeight < 200); if (tiles[0]) tiles[0].click(); }); await wait(120); }
        } else {
          for (let k = 0; k < 6; k++) {
            if ((await txt()).includes("You did it!")) break;
            await p.evaluate((k) => { const tiles = [...document.querySelectorAll(".lyla-root button.ly-tap")].filter((b) => !b.disabled && b.offsetHeight >= 110); if (tiles[k % Math.max(1, tiles.length)]) tiles[k % tiles.length].click(); }, k);
            await wait(250);
          }
        }
        await wait(400);
        stepsSeen[stepsSeen.length - 1] += (await txt()).includes("You did it!") ? " ✓solved" : " (not solved)";
        await shot(`02-lesson1-step${s}-played`);
      }
      if (label === "Quick check") {
        // answer each check question with first option
        const nq = await p.evaluate(() => [...document.querySelectorAll(".lyla-root div")].filter((d) => /^\d\. /.test((d.textContent || "").trim()) && d.children.length === 0).length);
        for (let q = 0; q < nq; q++) {
          await p.evaluate((q) => { const qs = [...document.querySelectorAll(".lyla-root div")].filter((d) => /^\d\. /.test((d.textContent || "").trim()) && d.children.length === 0); const card = qs[q] && qs[q].parentElement; const btn = card && [...card.querySelectorAll("button")].find((b) => !b.disabled); if (btn) btn.click(); }, q);
          await wait(200);
        }
        await shot(`02-lesson1-check`);
        await clk("Finish!"); await wait(1200);
        await shot("03-celebrate");
        c.celebrate = (await txt()).includes("Great job, Lyla!");
        break;
      }
      await clk("Next ›"); await wait(400);
    }
    c.stepsSeen = stepsSeen;
    c.lylaSaved = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem("study-path-lyla-v1") || "null"); } catch (e) { return "err"; } });
    c.antuaSaved = await p.evaluate(() => { try { const v = JSON.parse(localStorage.getItem("tutor-study-path-v2") || "null"); return v ? Object.keys(v.done || {}).length : null; } catch (e) { return "err"; } });
    await clk("🏠 Lyla’s home"); await wait(700);
    await shot("04-lyla-home-after", true);
    c.stickersOpen = await clk("🎁 Stickers"); await wait(700);
    await shot("05-stickers", true);
    // who persists
    await p.reload({ waitUntil: "networkidle0" }); await wait(1000);
    c.whoAfterReload = (await txt()).includes("Hi, Lyla!") ? "lyla" : "antua";
    await clk("‹ Lyla’s home"); await wait(400);
    await clk("‹ Antua"); await wait(700);
    c.backToAntua = await p.evaluate(() => /Good (morning|afternoon|evening)/.test(document.body.textContent) && /subjects/i.test(document.body.textContent) && !document.body.textContent.includes("Hi, Lyla!"));
    await shot("06-antua-home-back");
    // export includes lyla
    const dl = fs.mkdtempSync("/tmp/spdl-");
    const cdp = await p.createCDPSession();
    await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl, eventsEnabled: true }).catch(() => {});
    await p.evaluate(() => window.scrollTo(0, 99999)); await wait(300);
    await p.evaluate(() => { const el = [...document.querySelectorAll("button")].find((e) => e.textContent.includes("Export progress")); el && el.click(); });
    await wait(2000);
    const f = fs.readdirSync(dl)[0];
    if (f) { const j = JSON.parse(fs.readFileSync(path.join(dl, f), "utf8")); c.exportHasLyla = !!j.lyla; c.exportLylaDone = j.lyla ? Object.keys(j.lyla.progress.done) : null; }
    // import a backup with lyla progress
    const bk = path.join(dl, "imp.json");
    fs.writeFileSync(bk, JSON.stringify({ app: "study-path", version: 2, progress: { done: { "chem-atoms": true }, score: {}, missed: {}, box: {}, due: {}, days: [] }, lyla: { progress: { done: { "lyla-w1d1": "2026-12-07", "lyla-w1d2": "2026-12-07", "lyla-w1d3": "2026-12-07" }, stars: 9, days: [], checks: {} } } }));
    const inp = await p.$("input[type=file]"); await inp.uploadFile(bk); await wait(1200);
    c.importMsg = await p.evaluate(() => [...document.querySelectorAll("[role=status]")].map((e) => e.textContent).join(" "));
    c.lylaAfterImport = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("study-path-lyla-v1")).done));
    // offline
    await p.setOfflineMode(true);
    await p.reload({ waitUntil: "load" }); await wait(1500);
    const t = await txt();
    c.offlineLoads = t.includes("SUBJECTS") || t.includes("Hi, Lyla!") || t.includes("Good ");
    await clk("👑 Lyla"); await wait(600);
    c.offlineLyla = (await txt()).includes("Hi, Lyla!");
    await shot("07-offline-lyla");
    await p.setOfflineMode(false);
    await ctx.close();
  }
  report.errors = report.errors.filter((e) => !/INTERNET_DISCONNECTED/.test(e));
  console.log(JSON.stringify(report, null, 1));
  await b.close();
})();
