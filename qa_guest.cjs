const { chromium } = require("playwright");

const BASE = process.env.QA_BASE || "http://127.0.0.1:5173";

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 180)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 180)));

  const out = { steps: [] };
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.removeItem("fs_guest_draws"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);

  for (let i = 1; i <= 3; i += 1) {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: /Training mode/ }).first().click();
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: /^Apple/ }).first().click();
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: /Start Drawing/ }).first().click();
    await page.waitForTimeout(600);
    const box = await page.locator(".drawing-surface").boundingBox();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.55, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(350);
    const submit = page.getByRole("button", { name: /Submit drawing/ }).first();
    await submit.click();
    await page.waitForTimeout(600);
    out.steps.push({
      i,
      banner: await page.locator(".guest-trial-banner").innerText().catch(() => null),
      conf: await page.locator(".submit-confirmation").innerText().catch(() => null),
      signupCta: await page.getByRole("link", { name: /Save my work/ }).isVisible().catch(() => false),
      stored: await page.evaluate(() => localStorage.getItem("fs_guest_draws")),
    });
  }

  // 4th attempt -> gate
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  out.afterLimit = {
    gate: await page.locator(".auth-gate-card h2").innerText().catch(() => null),
    hasBanner: await page.locator(".guest-trial-banner").isVisible().catch(() => false),
  };
  await page.screenshot({ path: "qa-tmp-guest-gate.png" });
  out.errors = errors.slice(0, 6);
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
