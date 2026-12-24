const { chromium } = require("playwright");

const BASE = process.env.QA_BASE || "http://127.0.0.1:5173";

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 200)));

  const out = {};
  const target = process.argv[2] || "home";

  if (target === "home") {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    await page.screenshot({ path: "qa-tmp-home.png" });
    out.title = await page.title();
  }

  if (target === "signup") {
    await page.goto(BASE + "/signup", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    await page.screenshot({ path: "qa-tmp-signup.png", fullPage: true });
    out.fields = await page.evaluate(() => [...document.querySelectorAll("input")].map((i) => i.name));
  }

  if (target === "captcha") {
    await page.goto(BASE + "/signup", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    const box = page.locator(".captcha-box");
    out.captchaVisible = await box.isVisible();
    const q = await page.locator(".captcha-question").innerText();
    out.question = q;
    // wrong answer first
    await page.fill(".captcha-input", "999");
    await page.locator(".captcha-input").blur();
    await page.waitForTimeout(200);
    out.afterWrong = await page.locator(".captcha-status").innerText();
    // solve fresh question
    const q2 = await page.locator(".captcha-question").innerText();
    const parts = q2.replace(" = ?", "").split(" ");
    const a = Number(parts[0]);
    const op = parts[1];
    const b = Number(parts[2]);
    const ans = op === "+" ? a + b : a * b;
    await page.fill(".captcha-input", String(ans));
    await page.locator(".captcha-input").blur();
    await page.waitForTimeout(200);
    out.afterRight = await page.locator(".captcha-status").innerText();
    out.isVerifiedClass = await page.locator(".captcha-box").evaluate((e) => e.className);
  }

  if (target === "guest") {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => localStorage.removeItem("fs_guest_draws"));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    await page.screenshot({ path: "qa-tmp-guest-home.png" });
    out.banner = await page.evaluate(() => document.querySelector(".guest-trial-banner")?.innerText?.trim() || null);
    out.hasCanvasOrPicker = await page.evaluate(() => ({
      canvas: !!document.querySelector(".drawing-surface"),
      modeButtons: [...document.querySelectorAll("button")].map((b) => b.innerText.trim()).filter(Boolean).slice(0, 12),
    }));
  }

  if (target === "gate") {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => localStorage.setItem("fs_guest_draws", "3"));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    await page.screenshot({ path: "qa-tmp-gate.png" });
    out.gate = await page.evaluate(() => document.querySelector(".auth-gate-card")?.innerText?.trim() || null);
  }

  if (target === "contribute") {
    await page.goto(BASE + "/contribute", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "qa-tmp-contribute.png", fullPage: true });
    out.cards = await page.evaluate(() => document.querySelectorAll(".contribute-fruit-card").length);
  }

  if (target === "all") {
    const paths = ["/", "/about", "/contact", "/fruits", "/design", "/parent", "/contribute", "/signup", "/login"];
    out.pages = [];
    for (const p of paths) {
      await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(900);
      const info = await page.evaluate(() => {
        const h = document.querySelector(".app-header");
        const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const back = document.querySelector(".back-home-link");
        return {
          h1: document.querySelector("h1")?.innerText?.slice(0, 60) || null,
          headerW: h ? Math.round(h.getBoundingClientRect().width) : null,
          overflow,
          hasBack: !!back,
        };
      });
      out.pages.push({ path: p, ...info });
      const name = p === "/" ? "home" : p.replace(/\//g, "-").replace(/^-/, "");
      await page.screenshot({ path: `qa-tmp-${name}.png` });
    }
  }

  out.errors = errors.slice(0, 8);
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
