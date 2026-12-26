const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const res = [];
  ctx.on("response", async (r) => {
    const u = r.url();
    if (u.includes(":5000/auth/")) {
      const h = await r.allHeaders();
      res.push({
        url: u.slice(0, 55),
        status: r.status(),
        acao: h["access-control-allow-origin"] || null,
        acac: h["access-control-allow-credentials"] || null,
        setCookie: h["set-cookie"] ? h["set-cookie"].slice(0, 80) : null,
      });
    }
  });
  await page.goto("http://127.0.0.1:5173/login", { waitUntil: "domcontentloaded" });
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
  console.log(JSON.stringify({ path: await page.evaluate(() => location.pathname), cookies: await ctx.cookies(), res }, null, 2));
  await browser.close();
})();
