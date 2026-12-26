import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");
const browser = await chromium.launch({ executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(1500);
const r = await page.evaluate(async () => {
  const out = {};
  // Re-execute the inline preamble's body as a module to see the result.
  const code = [...document.scripts].find((s) => s.type === "module" && s.textContent.includes("injectIntoGlobalHook"));
  out.hasInline = Boolean(code);
  out.inlineLen = code ? code.textContent.length : 0;
  out.flagBefore = typeof window.__vite_plugin_react_preamble_installed__;
  // was the inline module even started? check if @react-refresh module evaluated twice
  try {
    const rr = await import("/@react-refresh");
    out.rrLoaded = Boolean(rr.injectIntoGlobalHook);
  } catch (e) { out.rrErr = String(e).slice(0, 200); }
  return out;
});
console.log(JSON.stringify(r));
await browser.close();
