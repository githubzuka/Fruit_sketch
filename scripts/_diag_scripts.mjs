import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");
const browser = await chromium.launch({ executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(1500);
const r = await page.evaluate(() => ({
  scripts: [...document.scripts].map(s => ({ type: s.type, src: s.src.slice(-40), len: (s.textContent || "").length, contentStart: (s.textContent || "").slice(0, 60) })),
}));
console.log(JSON.stringify(r, null, 1).slice(0, 1500));
await browser.close();
