import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");
const browser = await chromium.launch({ executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
page.on("console", (m) => console.log("C:", m.type(), m.text().slice(0, 200)));
page.on("pageerror", (e) => console.log("PE:", String(e).slice(0, 400)));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(1500);
const r = await page.evaluate(async () => {
  const out = { preambleType: typeof window.__vite_plugin_react_preamble_installed__, hook: Boolean(window.__REACT_DEVTOOLS_GLOBAL_HOOK__) };
  // Force-run the preamble import again and check the flag
  try { await import("/@react-refresh"); } catch (e) { out.rrErr = String(e).slice(0, 200); }
  await new Promise((res) => setTimeout(res, 300));
  out.afterRefresh = typeof window.__vite_plugin_react_preamble_installed__;
  out.rootKids = document.getElementById("root")?.children.length;
  return out;
});
console.log(JSON.stringify(r));
await browser.close();
