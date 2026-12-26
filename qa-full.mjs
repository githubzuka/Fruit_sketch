// Confirm the whole stack: frontend (5173) -> backend (5000).
export default async function run(page) {
  const errors = [];
  const failed = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });
  page.on("requestfailed", (r) => failed.push(r.url().slice(0, 90)));

  await page.goto("http://localhost:5173/contribute", { waitUntil: "domcontentloaded", timeout: 20000 });
  await page.waitForSelector(".contribute-fruit-card, .offline-steps", { timeout: 20000 }).catch(() => { });
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    objects: document.querySelectorAll(".contribute-fruit-card").length,
    photos: [...document.querySelectorAll(".contribute-fruit-card img")].filter((i) => i.complete && i.naturalWidth > 0).length,
    offline: !!document.querySelector(".offline-steps"),
  }));

  // login as admin to check cookies still work on localhost
  await page.goto("http://localhost:5173/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("form.auth-form", { timeout: 10000 });
  await page.fill('input[name="email"]', process.env.ADMIN_EMAIL || "");
  await page.fill('input[name="password"]', process.env.ADMIN_PASSWORD || "");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2200);
  const admin = await page.evaluate(() => ({
    path: location.pathname,
    hero: !!document.querySelector(".admin-hero"),
    totals: document.querySelector(".admin-totals")?.innerText?.slice(0, 70) || null,
  }));

  return { state, admin, errors, failed };
}
