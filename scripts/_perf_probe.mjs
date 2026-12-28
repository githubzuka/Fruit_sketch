import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");

const URL = process.argv[2] || "http://127.0.0.1:5173/";
const RUNS = Number(process.argv[3] || 1);

const browser = await chromium.launch({
  executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe",
  headless: true,
});

for (let i = 0; i < RUNS; i++) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  const requests = [];
  const failed = [];
  page.on("request", (r) => requests.push({ url: r.url(), method: r.method() }));
  page.on("requestfailed", (r) => failed.push({ url: r.url(), err: r.failure()?.errorText }));
  page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE-ERR:", m.text().slice(0, 200)); });

  const t0 = Date.now();
  await page.goto(URL, { waitUntil: "load", timeout: 60000 });
  const tLoad = Date.now() - t0;

  const paint = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0] || {};
    const paints = performance.getEntriesByType("paint").map((p) => [p.name, Math.round(p.startTime)]);
    return {
      ttfb: Math.round(nav.responseStart || 0),
      domContentLoaded: Math.round(nav.domContentLoadedEventEnd || 0),
      loadEvent: Math.round(nav.loadEventEnd || 0),
      duration: Math.round(nav.duration || 0),
      paints,
      resources: performance.getEntriesByType("resource")
        .map((r) => ({ name: r.name.replace("http://127.0.0.1:5173", ""), ms: Math.round(r.duration), size: r.transferSize }))
        .sort((a, b) => b.ms - a.ms)
        .slice(0, 15),
      totalResources: performance.getEntriesByType("resource").length,
    };
  });

  // How long until the app actually renders content + until it settles
  const tRenderStart = Date.now();
  await page.waitForSelector("#root > *", { timeout: 30000 }).catch(() => { });
  const tFirstChild = Date.now() - tRenderStart;

  const state = await page.evaluate(() => ({
    rootChildren: document.getElementById("root")?.children.length || 0,
    text: document.body.innerText.replace(/\s+/g, " ").slice(0, 160),
  }));

  console.log(JSON.stringify({
    run: i + 1,
    gotoLoadMs: tLoad,
    msUntilReactContent: tFirstChild,
    nav: { ttfb: paint.ttfb, dcl: paint.domContentLoaded, load: paint.loadEvent, duration: paint.duration },
    paints: paint.paints,
    totalResources: paint.totalResources,
    slowest: paint.resources,
    failed,
    state,
  }, null, 2));

  await ctx.close();
}

await browser.close();
