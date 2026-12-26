import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");
const browser = await chromium.launch({ executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const isDev = await page.evaluate(() => 0).catch(() => {});
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(2500);
const r = await page.evaluate(() => ({
  preamble: typeof window.__vite_plugin_react_preamble_installed__,
  hook: Boolean(window.__REACT_DEVTOOLS_GLOBAL_HOOK__),
  kids: document.getElementById("root")?.children.length,
  scripts: [...document.scripts].map(s => (s.src || "inline").slice(0, 40)).join(" | "),
}));
console.log(JSON.stringify(r));
await browser.close();
