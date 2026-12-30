const { chromium } = require("playwright");

const BASE = process.env.QA_BASE || "http://127.0.0.1:5173";

function solve(q) {
  const parts = q.replace(" = ?", "").split(" ");
  const b = Number(parts[2]);
  return parts[1] === "+" ? Number(parts[0]) + b : Number(parts[0]) * b;
}

async function signupPage(page) {
  await page.goto(BASE + "/signup", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  const tag = Math.random().toString(36).slice(2, 7);
  await page.fill('input[name="name"]', "QA Artist " + tag);
  await page.fill('input[name="email"]', `qa_${tag}@example.com`);
  await page.fill('input[name="password"]', "password123");
  const confirm = page.locator('input[name="confirmPassword"]');
  if (await confirm.count()) await confirm.fill("password123");
  await page.fill(".captcha-input", S    tring(solve(await page.locator(".captcha-question").innerText())));
  await page.locator(".captcha-input").blur();
  await page.waitForTimeout(200);
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(1800);
  return tag;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 200)));

  const tag = await signupPage(page);
  console.log("signed up", tag, "path:", await page.evaluate(() => location.pathname));

  // go to the drawing page, pick apple, draw a rough apple outline, submit
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(700);
  // the app may open on the mode picker or the fruit picker
  if (await page.getByRole("button", { name: /Training mode/ }).count()) {
    await page.getByRole("button", { name: /Training mode/ }).first().click();
    await page.waitForTimeout(600);
  }
  const apple = page.locator(".fruit-choice", { hasText: "Apple" }).first();
  if (await apple.count()) {
    await apple.click();
    await page.waitForTimeout(500);
  }
  const start = page.getByRole("button", { name: /Start Drawing/ });
  if (await start.count()) {
    await start.first().click();
    await page.waitForTimeout(1400);
  }
  await page.locator(".drawing-surface").waitFor({ timeout: 15000 });

  const box = await page.locator(".drawing-surface").boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx - 90, cy + 20);
  await page.mouse.down();
  await page.mouse.move(cx - 70, cy - 60, { steps: 10 });
  await page.mouse.move(cx, cy - 90, { steps: 10 });
  await page.mouse.move(cx + 70, cy - 60, { steps: 10 });
  await page.mouse.move(cx + 90, cy + 20, { steps: 10 });
  await page.mouse.move(cx + 40, cy + 90, { steps: 10 });
  await page.mouse.move(cx - 40, cy + 90, { steps: 10 });
  await page.mouse.move(cx - 90, cy + 20, { steps: 10 });
  await page.mouse.up();
  // stem
  await page.mouse.move(cx, cy - 88);
  await page.mouse.down();
  await page.mouse.move(cx + 6, cy - 125, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);

  await page.getByRole("button", { name: /Submit drawing/ }).first().click();
  await page.waitForTimeout(5000);
  await page.screenshot({ path: "qa-tmp-report.png", fullPage: true });

  const info = await page.evaluate(() => {
    const r = document.querySelector(".drawing-report");
    if (!r) return { found: false };
    const userImg = r.querySelector(".report-compare-user img");
    const realImg = r.querySelector(".report-compare-real img");
    const imgs = [...r.querySelectorAll("img")];
    return {
      found: true,
      title: r.querySelector(".report-title")?.innerText,
      similarity: r.querySelector(".report-similarity")?.innerText,
      userImg: userImg ? { w: userImg.naturalWidth, h: userImg.naturalHeight, complete: userImg.complete } : null,
      realImg: realImg ? { src: realImg.currentSrc.slice(-40), w: realImg.naturalWidth, h: realImg.naturalHeight, complete: realImg.complete } : null,
      imgsBroken: imgs.filter((i) => i.complete && i.naturalWidth === 0).length,
      hasJsonLd: !!r.querySelector('script[type="application/ld+json"]'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      reportW: Math.round(r.getBoundingClientRect().width),
    };
  });
  console.log(JSON.stringify(info, null, 2));

  // mobile viewport check of the same report
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  const mob = await page.evaluate(() => {
    const r = document.querySelector(".drawing-report");
    const frames = [...r.querySelectorAll(".report-compare-frame")].map((f) => Math.round(f.getBoundingClientRect().width));
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      frames,
      compareH: Math.round(r.querySelector(".report-compare").getBoundingClientRect().height),
    };
  });
  console.log("mobile", JSON.stringify(mob));
  await page.screenshot({ path: "qa-tmp-report-mobile.png", fullPage: true });

  console.log("errors", errors.slice(0, 6));
  await browser.close();
})();
