// Walk every Lyla lesson's steps, play each activity, screenshot. Usage: node scripts/lyla-all.cjs URL [light|dark]
const puppeteer = require("/workspace/study-path-qa/node_modules/puppeteer-core");
const fs = require("fs"), path = require("path");
const URL0 = process.argv[2] || "http://127.0.0.1:4173/study-path/";
const scheme = process.argv[3] || "light";
const OUT = path.join(__dirname, "..", "test-shots", "lyla-all", scheme); fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: "new" });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: scheme }]);
  const errs = [];
  p.on("console", (m) => { if (["error", "warning"].includes(m.type())) errs.push(m.text().slice(0, 200)); });
  p.on("pageerror", (e) => errs.push("PAGEERROR " + e.message));
  await p.goto(URL0, { waitUntil: "networkidle0" }); await wait(800);
  await p.evaluate(() => [...document.querySelectorAll("button")].find((e) => e.textContent.includes("Lyla") && e.getAttribute("role") === "tab").click()); await wait(600);
  const titles = await p.evaluate(() => { const bs = [...document.querySelectorAll(".lyla-root button")].filter((b) => /15(–20)? min/.test(b.textContent) && !/NEXT LESSON/.test(b.textContent)); return bs.map((b) => b.textContent.trim()); });
  const results = [];
  for (let li = 0; li < titles.length; li++) {
    await p.evaluate((li) => { const bs = [...document.querySelectorAll(".lyla-root button")].filter((b) => /15(–20)? min/.test(b.textContent) && !/NEXT LESSON/.test(b.textContent)); bs[li] && bs[li].click(); }, li);
    await wait(400);
    for (let s = 0; s < 8; s++) {
      const label = await p.evaluate(() => { const el = [...document.querySelectorAll(".lyla-root div")].find((d) => d.children.length === 0 && /^(Today I can|For grown-ups|Play time|Hands-on fun|Quick check)/.test(d.textContent.trim())); return el ? el.textContent.trim() : null; });
      if (!label) break;
      let solved = "";
      if (label.startsWith("Play time")) {
        const prompt = await p.evaluate(() => { const el = [...document.querySelectorAll(".lyla-root div")].find((d) => d.style.textAlign === "center" && d.style.fontWeight === "900" && d.children.length === 0 && d.style.fontSize === "23px"); return el ? el.textContent : ""; });
        if (/^Tap (each|the butterflies)/.test(prompt)) {
          const n = await p.evaluate(() => document.querySelectorAll("button[data-count-item]").length);
          for (let k = 0; k < n; k++) { await p.evaluate((k) => { const b = document.querySelectorAll("button[data-count-item]")[k]; b && b.click(); }, k); await wait(120); }
        } else if (/Match/.test(prompt)) {
          outer: for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
            await p.evaluate((i, j) => { const cols = [...document.querySelectorAll(".lyla-root div")].filter((d) => d.style.flexDirection === "column" && d.style.flex === "1 1 0%"); if (cols.length < 2) return; const L = cols[0].querySelectorAll("button"), R = cols[cols.length - 1].querySelectorAll("button"); if (L[i] && !L[i].disabled) L[i].click(); if (R[j] && !R[j].disabled) R[j].click(); }, i, j);
            await wait(60);
            if (await p.evaluate(() => document.body.textContent.includes("You did it!"))) break outer;
          }
        } else if (/order/.test(prompt)) {
          const ORDERS = { "pig": ["p", "i", "g"], "My unicorn": ["My", "unicorn", "is", "pink."], "story": ["The flowers won't bloom", "Lily gives water and sun", "The flowers bloom!"] };
          const key = /pig/.test(prompt) ? "pig" : /sentence/.test(prompt) ? "My unicorn" : "story";
          for (const want of ORDERS[key]) {
            await p.evaluate((want) => { const tiles = [...document.querySelectorAll(".lyla-root button.ly-tap")].filter((b) => b.offsetHeight >= 70 && b.offsetHeight < 200 && !b.disabled); const t = tiles.find((b) => b.textContent.includes(want)); t && t.click(); }, want);
            await wait(200);
          }
          for (let perm = 99; perm < 100; perm++) {
            const ok = await p.evaluate((perm) => {
              const tiles = [...document.querySelectorAll(".lyla-root button.ly-tap")].filter((b) => b.offsetHeight >= 70 && b.offsetHeight < 200 && !b.disabled);
              if (!tiles.length) return false;
              return true;
            }, perm);
            if (!ok) break;
            // try next unused tile in rotation
            await p.evaluate((perm) => { const tiles = [...document.querySelectorAll(".lyla-root button.ly-tap")].filter((b) => b.offsetHeight >= 70 && b.offsetHeight < 200 && !b.disabled); const t = tiles[perm % tiles.length]; t && t.click(); }, perm);
            await wait(150);
            if (await p.evaluate(() => document.body.textContent.includes("You did it!"))) break;
          }
        } else {
          for (let k = 0; k < 6; k++) {
            if (await p.evaluate(() => document.body.textContent.includes("You did it!"))) break;
            await p.evaluate((k) => { const tiles = [...document.querySelectorAll(".lyla-root button.ly-tap")].filter((b) => !b.disabled && b.offsetHeight >= 110); const t = tiles[k % Math.max(1, tiles.length)]; t && t.click(); }, k);
            await wait(250);
          }
        }
        await wait(300);
        solved = (await p.evaluate(() => document.body.textContent.includes("You did it!"))) ? "solved" : "NOT solved";
      }
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) errs.push(`OVERFLOW L${li} s${s}`);
      await p.screenshot({ path: `${OUT}/L${String(li).padStart(2, "0")}-s${s}.png`, fullPage: true });
      results.push(`L${li}:${label}${solved ? " " + solved : ""}`);
      if (label.startsWith("Quick check")) {
        await p.evaluate(() => { const el = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Finish!")); el && el.click(); }); await wait(600);
        await p.screenshot({ path: `${OUT}/L${String(li).padStart(2, "0")}-celebrate.png` });
        await p.evaluate(() => { const el = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Lyla’s home")); el && el.click(); }); await wait(600);
        break;
      }
      await p.evaluate(() => { const el = [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith("Next ›")); el && el.click(); }); await wait(300);
    }
  }
  console.log(JSON.stringify({ lessons: titles.length, results, errs }, null, 1));
  await b.close();
})();
