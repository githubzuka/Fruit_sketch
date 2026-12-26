import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");
const browser = await chromium.launch({ executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
page.on("console", (m) => console.log("C:", m.type(), m.text().slice(0, 400)));
page.on("pageerror", (e) => console.log("PE:", String(e).slice(0, 800)));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(1500);
const r = await page.evaluate(async () => {
  const out = { root: document.getElementById("root")?.children.length };
  try {
    const m = await import("/src/main.jsx");
    out.main = "imported " + Object.keys(m).join(",");
  } catch (e) { out.mainErr = String(e && (e.stack || e)).slice(0, 700); }
  await new Promise((res) => setTimeout(res, 1200));
  out.rootAfter = document.getElementById("root")?.children.length;
  out.html = document.getElementById("root")?.innerHTML.slice(0, 120);
  return out;
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
