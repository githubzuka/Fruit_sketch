const { chromium } = require("playwright");

const BASE = process.env.QA_BASE || "http://127.0.0.1:5173";
const API = "http://localhost:5000";

function solve(q) {
  const parts = q.replace(" = ?", "").split(" ");
  const a = Number(parts[0]);
  const b = Number(parts[2]);
  return parts[1] === "+" ? a + b : a * b;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 180)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 180)));

  const out = {};
  await page.goto(BASE + "/signup", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);

  // pick the Parent role (radio button)
  await page.getByRole("radio", { name: /Parent/i }).click();
  await page.waitForTimeout(250);
  out.childFieldVisible = await page.locator('input[name="childEmail"]').isVisible();

  const tag = Math.random().toString(36).slice(2, 8);
  await page.fill('input[name="name"]', "QA Parent " + tag);
  await page.fill('input[name="email"]', `qa_${tag}@example.com`);
  await page.fill('input[name="childEmail"]', `kid_${tag}@example.com`);
  await page.fill('input[name="password"]', "password123");
  await page.fill('input[name="confirmPassword"]', "password123");

  // 1) submit without solving the captcha -> inline error, no navigation
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(400);
  out.withoutCaptcha = {
    error: await page.locator(".form-error").innerText().catch(() => null),
    path: await page.evaluate(() => location.pathname),
  };

  // 2) solve and submit
  const q = await page.locator(".captcha-question").innerText();
  await page.fill(".captcha-input", String(solve(q)));
  await page.locator(".captcha-input").blur();
  await page.waitForTimeout(250);
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(2000);
  out.afterSignup = {
    path: await page.evaluate(() => location.pathname),
    h1: await page.locator("h1").first().innerText().catch(() => null),
    linked: await page.locator(".parent-link-card").innerText().catch(() => null),
    visible: await page.locator(".parent-link-card").isVisible().catch(() => false),
    cookie: (await ctx.cookies()).map((c) => `${c.name}@${c.domain}`),
    allCookies: await ctx.cookies(),
  };
  await page.screenshot({ path: "qa-tmp-parent.png", fullPage: true });

  // 3) session survives a reload / is exposed by /auth/me through the proxy?
  const me = await page.evaluate(async (api) => {
    const r = await fetch(api + "/auth/me", { credentials: "include" });
    return { status: r.status, body: await r.json() };
  }, API);
  out.meViaProxy = me;

  // 4) API-level check: does the http://localhost:5000 cookie authenticate?
  const direct = await page.evaluate(async (api) => {
    const r = await fetch(api + "/auth/me", { credentials: "include" });
    return { status: r.status, body: await r.json() };
  }, "http://localhost:5000");
  out.meDirect = direct;

  out.errors = errors.slice(0, 6);
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
