// Signed-in QA part 2: draw + submit several times, see unlimited allowance and report.
export default async function run(page) {
  const out = {};
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".mode-options");
  await page.locator(".mode-option", { hasText: "Training mode" }).click();
  await page.waitForSelector(".fruit-picker-grid");
  await page.getByRole("button", { name: /Red apple photo Apple/ }).click();
  await page.locator(".start-drawing-button").click();
  await page.waitForSelector(".studio-card");
  await page.waitForTimeout(1200);

  out.allowance = await page.evaluate(() => document.querySelector(".studio-card .mode-allowance")?.innerText);
  await page.screenshot({ path: "qa-signedin-studio.png" });

  const draw = async () => {
    const box = await page.evaluate(() => { const b = document.querySelector(".canvas-area").getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
    // Draw a round apple-ish shape in red so the predictor has something to chew on
    await page.locator(".studio-tools .color-swatch").nth(2).click();
    await page.mouse.move(box.x + box.w * 0.38, box.y + box.h * 0.42);
    await page.mouse.down();
    await page.mouse.move(box.x + box.w * 0.5, box.y + box.h * 0.28, { steps: 10 });
    await page.mouse.move(box.x + box.w * 0.64, box.y + box.h * 0.42, { steps: 10 });
    await page.mouse.move(box.x + box.w * 0.58, box.y + box.h * 0.66, { steps: 10 });
    await page.mouse.move(box.x + box.w * 0.42, box.y + box.h * 0.66, { steps: 10 });
    await page.mouse.move(box.x + box.w * 0.38, box.y + box.h * 0.42, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(200);
  };

  await draw();
  await page.locator(".submit-button").click();
  await page.waitForTimeout(700);
  out.submitted1 = await page.evaluate(() => ({
    panel: document.querySelector(".submit-panel")?.innerText.replace(/\s+/g, " ").slice(0, 500),
    hasPrediction: !!document.querySelector(".prediction-card, .prediction-result, .prediction-box"),
    allowance: document.querySelector(".studio-card .mode-allowance")?.innerText,
  }));
  // wait for the report/confirmation (mock predictor is fast)
  await page.waitForFunction(() => !!document.querySelector(".submit-confirmation"), null, { timeout: 15000 }).catch(() => { });
  out.afterReport = await page.evaluate(() => ({
    confirmation: document.querySelector(".submit-confirmation")?.innerText.replace(/\s+/g, " "),
    panel: document.querySelector(".submit-panel")?.innerText.replace(/\s+/g, " ").slice(0, 700),
  }));
  await page.screenshot({ path: "qa-signedin-report.png", fullPage: false });

  // Draw another (unlimited) — click "Draw another"
  const another = page.getByRole("button", { name: /Draw another/i });
  out.hasDrawAnother = await another.count();
  if (await another.count()) {
    await another.first().click();
    await page.waitForSelector(".fruit-picker-grid");
    await page.getByRole("button", { name: /Banana photo Banana/ }).click();
    await page.locator(".start-drawing-button").click();
    await page.waitForSelector(".studio-card");
    await page.waitForTimeout(600);
    await draw();
    await page.locator(".submit-button").click();
    await page.waitForFunction(() => !!document.querySelector(".submit-confirmation"), null, { timeout: 15000 }).catch(() => { });
    out.second = await page.evaluate(() => ({
      confirmation: document.querySelector(".submit-confirmation")?.innerText.replace(/\s+/g, " "),
      allowance: document.querySelector(".studio-card .mode-allowance")?.innerText,
    }));
  }

  // Profile
  await page.goto("http://127.0.0.1:5173/profile", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  out.profile = await page.evaluate(() => ({
    usage: document.querySelector(".profile-usage")?.innerText.replace(/\s+/g, " ").slice(0, 400),
    stats: document.querySelector(".profile-stats")?.innerText.replace(/\s+/g, " ").slice(0, 300),
  }));
  await page.screenshot({ path: "qa-signedin-profile.png", fullPage: false });
  return out;
}
