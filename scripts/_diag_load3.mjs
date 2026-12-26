import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/USER/.vscode/extensions/danielsanmedium.dscodegpt-3.24.98/standalone/node_modules/patchright");
const browser = await chromium.launch({ executablePath: "C:/Users/USER/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe", headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const reqs = [];
page.on("request", (r) => reqs.push(r.resourceType() + " " + r.url().split("5173")[1]?.slice(0, 70)));
page.on("response", (r) => { if (r.status() >= 400) reqs.push("!! " + r.status() + " " + r.url().split("5173")[1]?.slice(0, 70)); });
page.on("requestfailed", (r) => reqs.push("FAIL " + r.url().split("5173")[1]?.slice(0, 70) + " " + r.failure()?.errorText));
page.on("console", (m) => reqs.push("C " + m.type() + " " + m.text().slice(0, 120)));
page.on("pageerror", (e) => reqs.push("PE " + String(e).slice(0, 200)));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(4000);
console.log("root:", await page.evaluate(() => document.getElementById("root")?.children.length));
console.log("scripts:", await page.evaluate(() => [...document.scripts].map(s => s.src || "inline").join(",")));
console.log("TOTAL", reqs.length); console.log(reqs.slice(25).join("\n"));
await browser.close();

