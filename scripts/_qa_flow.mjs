// Full guest-trial flow on a session page: 3 drawings then gate, plus mobile layout.
export default async function run(page) {
  const out = {};
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".mode-options");
  await page.waitForTimeout(300);

  out.modePicker = (await page.locator(".mode-options").innerText()).replace(/\s+/g, " ");
  await page.locator(".mode-option", { hasText: "Training mode" }).click();
  await page.waitForSelector(".fruit-picker-grid");
  await page.waitForTimeout(400);
  await page.screenshot({ path: "qa-flow-picker.png" });

  const drawOne = async (fruitRe, shotName) => {
    await page.getByRole("button", { name: fruitRe }).click();
    await page.waitForSelector(".start-drawing-button");
    await page.locator(".start-drawing-button").click();
    await page.waitForSelector(".studio-card");
    await page.waitForTimeout(400);
    const box = await page.evaluate(() => { const b = document.querySelector(".canvas-area").getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
    await page.mouse.move(box.x + box.w * 0.3, box.y + box.h * 0.3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.w * 0.55, box.y + box.h * 0.55, { steps: 8 });
    await page.mouse.move(box.x + box.w * 0.72, box.y + box.h * 0.4, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(250);
    await page.screenshot({ path: shotName });
    return page.evaluate(() => ({
      submitInView: (() => { const b = document.querySelector(".submit-button")?.getBoundingClientRect(); return b ? b.top >= 0 && b.bottom <= innerHeight : null; })(),
      strokes: document.querySelector(".studio-tools .sidebar-heading span")?.innerText,
    }));
  };

  await drawOne(/Red apple photo Apple/, "qa-flow-1.png");
  out.before1 = await page.evaluate(() => ({ banner: document.querySelector(".guest-trial-banner")?.innerText.replace(/\s+/g, " ") }));
  await page.locator(".submit-button").click();
  await page.waitForSelector(".guest-submit-prompt", { timeout: 4000 });
  out.after1 = await page.evaluate(() => ({
    stored: localStorage.getItem("fs_guest_draws"),
    keep: document.querySelector(".guest-submit-prompt .text-button")?.innerText,
    promptHeading: document.querySelector(".guest-submit-prompt h3")?.innerText,
    banner: document.querySelector(".guest-trial-banner")?.innerText.replace(/\s+/g, " "),
  }));
  await page.screenshot({ path: "qa-flow-1-prompt.png" });

  // Keep drawing -> fruit picker (practice)
  await page.getByRole("button", { name: /Keep drawing/ }).click();
  await page.waitForSelector(".fruit-picker-grid");
  out.step2 = await page.evaluate(() => ({
    heading: document.querySelector("#fruit-picker-title")?.innerText,
    mode: document.querySelector(".setup-step")?.innerText,
  }));
  await drawOne(/Banana photo Banana/, "qa-flow-2.png");
  await page.locator(".submit-button").click();
  await page.waitForSelector(".guest-submit-prompt", { timeout: 4000 });
  out.after2 = await page.evaluate(() => ({ stored: localStorage.getItem("fs_guest_draws"), keep: document.querySelector(".guest-submit-prompt .text-button")?.innerText }));
  await page.getByRole("button", { name: /Keep drawing/ }).click();
  await page.waitForSelector(".fruit-picker-grid");

  await drawOne(/Green pear photo Pear/, "qa-flow-3.png");
  await page.locator(".submit-button").click();
  await page.waitForSelector(".guest-submit-prompt", { timeout: 4000 });
  out.after3 = await page.evaluate(() => ({
    stored: localStorage.getItem("fs_guest_draws"),
    keep: document.querySelector(".guest-submit-prompt .text-button")?.innerText || null,
    banner: document.querySelector(".guest-trial-banner")?.innerText.replace(/\s+/g, " "),
    promptHeading: document.querySelector(".guest-submit-prompt h3")?.innerText,
  }));
  await page.screenshot({ path: "qa-flow-3-prompt.png" });

  // Go to mode picker again -> guest should see trial note
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".mode-options").catch(() => { });
  await page.waitForTimeout(500);
  out.afterReload = await page.evaluate(() => ({
    body: document.body.innerText.replace(/\s+/g, " ").slice(0, 400),
  }));
  await page.screenshot({ path: "qa-flow-gate.png" });
  return out;
}
