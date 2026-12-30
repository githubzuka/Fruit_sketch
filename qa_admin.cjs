const { chromium } = require("playwright");

const BASE = process.env.QA_BASE || "http://127.0.0.1:5173";

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 950 } });
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 180)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 180)));
  page.on("response", (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url().slice(0, 90)}`); });

  // login as admin
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  await page.fill('input[name="email"]', process.env.ADMIN_EMAIL || "");
  await page.fill('input[name="password"]', process.env.ADMIN_PASSWORD || "");
  const q = await page.locator(".captcha-question").innerText();
  const p = q.replace(" = ?", "").split(" ");
  const ans = p[1] === "+" ? Number(p[0]) + Number(p[2]) : Number(p[0]) * Number(p[2]);
  await page.fill(".captcha-input", String(ans));
  await page.locator(".captcha-input").blur();
  await page.waitForTimeout(200);
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(2500);
  console.log("after login:", await page.evaluate(() => location.pathname));

  await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: "qa-tmp-admin.png", fullPage: true });

  const info = await page.evaluate(() => {
    const text = (sel) => document.querySelector(sel)?.innerText?.trim().slice(0, 80) || null;
    return {
      path: location.pathname,
      h1: text("h1"),
      cards: document.querySelectorAll(".admin-card, .admin-stat, .stat-card").length,
      sections: [...document.querySelectorAll("h2, h3")].map((h) => h.innerText.trim()).slice(0, 14),
      bodyLen: document.body.innerText.length,
      loading: !!document.querySelector(".admin-loading, .loading-spinner"),
      error: document.querySelector(".form-error, .admin-error")?.innerText?.trim() || null,
      tables: document.querySelectorAll("table").length,
      rows: document.querySelectorAll("tbody tr").length,
    };
  });
  console.log(JSON.stringify(info, null, 2));
  console.log("failed requests:", failed.slice(0, 10));
  console.log("console errors:", errors.slice(0, 8));
  await browser.close();
})();
