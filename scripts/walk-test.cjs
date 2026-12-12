const puppeteer = require("/workspace/study-path-qa/node_modules/puppeteer-core");
const path = require("path");
const fs = require("fs");
(async () => {
  const mode = process.argv[2] || "light"; // light|dark
  const rm = process.argv[3] === "rm";
  const only = process.argv[4] || ""; // subject name filter
  const out = path.join(__dirname, "..", "test-shots", "walk", `${mode}${rm ? "-rm" : ""}`);
  fs.mkdirSync(out, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu"], headless: "new" });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  if (rm) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errs.push("PAGEERROR " + e.message));
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: mode }, ...(rm ? [{ name: "prefers-reduced-motion", value: "reduce" }] : [])]); await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/study-path/", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const click = async (txt) => page.evaluate((t) => {
    const b = [...document.querySelectorAll("button")].find((el) => !el.disabled && (el.textContent.trim().startsWith(t) || el.getAttribute("aria-label") === t));
    if (b) { b.click(); return true; } return false;
  }, txt);
  const overflow = async () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const shot = async (name) => { await page.screenshot({ path: path.join(out, name + ".png"), fullPage: true }); if (await overflow()) errs.push("OVERFLOW on " + name); };
  await shot("00-home");
  const subjects = await page.evaluate(() => [...document.querySelectorAll("button")].map((b) => b.textContent).filter((t) => / lessons$/.test(t)).map((t) => t.replace(/\d+\/\d+ lessons$/, "")));
  for (const s of subjects) {
    if (only && !s.startsWith(only)) continue;
    await click(s); await wait(400);
    await shot(`${s.slice(0, 6)}-0subject`);
    const units = await page.evaluate(() => [...document.querySelectorAll("button")].filter((b) => /cards ·/.test(b.textContent)).map((b) => b.querySelector("span").textContent));
    for (let ui = 0; ui < units.length; ui++) {
      const u = units[ui];
      await page.evaluate((t) => { const b = [...document.querySelectorAll("button")].find((el) => /cards ·/.test(el.textContent) && el.querySelector("span").textContent === t); b && b.click(); }, u);
      await wait(rm ? 400 : 300);
      for (let c = 0; c < 16; c++) {
        await wait(rm ? 300 : 2500);
        for (const sel of ['[data-reveal="all"]', '[data-essay]', '[data-flash-card]', '[data-flash-next]']) { for (let k = 0; k < 6; k++) { const did = await page.evaluate((q) => { const b = document.querySelector(q); if (b) { b.click(); return true; } return false; }, sel); if (!did) break; await wait(120); if (sel !== '[data-reveal="all"]') break; } }
        await shot(`${s.slice(0, 6)}-${ui}-${c}`);
        const isSum = await page.evaluate(() => !!document.body.textContent.includes("What to remember"));
        if (isSum) break;
        await wait(260);
        await click("Continue");
      }
      await wait(260);
      await click("Start quick check"); await wait(400);
      // answer quiz: pick first option / type x / tap order chips in shown order
      for (let q = 0; q < 6; q++) {
        const done = await page.evaluate(() => document.body.textContent.includes("complete"));
        if (done) break;
        await page.evaluate(() => {
          const inp = document.querySelector("input");
          if (inp) { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(inp, "6"); inp.dispatchEvent(new Event("input", { bubbles: true })); }
        });
        await wait(80);
        const ok = await click("Check");
        if (!ok) {
          for (let k = 0; k < 6; k++) { await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((el) => el.style.borderRadius === "999px" && !el.disabled && el.style.minHeight === "48px"); b && b.click(); }); await wait(60); }
          if (!(await click("Check order"))) await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((el) => /^[A-D]/.test(el.textContent) && el.style.minHeight === "58px"); b && b.click(); });
        }
        await wait(500);
        if (ui === 0 && q === 0) await shot(`${s.slice(0, 6)}-${ui}-quiz`);
        if (!(await click("Continue"))) await click("See results");
        await wait(350);
      }
      if (ui === 0) { await wait(900); await shot(`${s.slice(0, 6)}-${ui}-result`); }
      await click("Home"); await wait(300);
      await click(s); await wait(300);
    }
    await click("Back"); await wait(300);
  }
  await shot("99-home-after");
  await click("Review queue"); await wait(400); await shot("98-review");
  console.log(JSON.stringify({ subjects, errs: [...new Set(errs)] }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
