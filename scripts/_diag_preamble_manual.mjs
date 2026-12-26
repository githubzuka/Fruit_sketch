import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");
const browser = await chromium.launch({ executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
page.on("console", (m) => console.log("C:", m.type(), m.text().slice(0, 300)));
page.on("pageerror", (e) => console.log("PE:", String(e).slice(0, 500)));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(1200);
const r = await page.evaluate(async () => {
  const out = {};
  try { const rr = await import("/@react-refresh"); out.rrKeys = Object.keys(rr); rr.injectIntoGlobalHook(window); window.__vite_plugin_react_preamble_installed__ = true; out.injected = true; } catch (e) { out.err = String(e).slice(0, 400); }
  await new Promise((res) => setTimeout(res, 500));
  out.flag = typeof window.__vite_plugin_react_preamble_installed__;
  return out;
});
console.log(JSON.stringify(r));
await page.waitForTimeout(800);
console.log("root:", await page.evaluate(() => document.getElementById("root")?.children.length));
await browser.close();
