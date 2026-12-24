const { chromium } = require("playwright");

const BASE = process.env.QA_BASE || "http://127.0.0.1:5173";

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 160)));

  // slow images so lazy loading has time to settle
  await page.goto(BASE + "/contribute", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".contribute-fruit-card", { timeout: 20000 });
  await page.evaluate(async () => {
    // scroll through the grid to trigger every lazy image
    const step = window.innerHeight * 0.7;
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 250));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(4000);

  const cards = await page.evaluate(() => {
    return [...document.querySelectorAll(".contribute-fruit-card")].map((c) => {
      const img = c.querySelector("img");
      const strong = c.querySelector("strong");
      return {
        name: strong ? strong.textContent.trim() : "",
        img: img ? (img.currentSrc || img.src).slice(0, 70) : null,
        loaded: img ? img.complete && img.naturalWidth > 0 : null,
        w: img ? img.naturalWidth : 0,
        art: c.querySelector(".contribute-fruit-art").className,
      };
    });
  });
  const out = {
    total: cards.length,
    loaded: cards.filter((c) => c.loaded).length,
    broken: cards.filter((c) => !c.loaded).map((c) => c.name + " :: " + c.img),
    emojiOnly: cards.filter((c) => !c.img).map((c) => c.name),
  };
  await page.screenshot({ path: "qa-tmp-contribute.png", fullPage: true });
  out.errors = errors.slice(0, 6);
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
