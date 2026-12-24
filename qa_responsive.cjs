const { chromium } = require("playwright");

const BASE = process.env.QA_BASE || "http://127.0.0.1:5173";

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 160)));

  const out = { widths: [] };
  for (const w of [1920, 1440, 1280, 1120, 980, 768, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => {
      const header = document.querySelector(".app-header");
      const items = [...document.querySelectorAll(".app-header .brand-panel, .app-header .nav-tile, .app-header .header-link, .app-header .auth-action, .app-header .mobile-menu-button, .app-header .mode-pill")]
        .filter((e) => e.getBoundingClientRect().width > 0);
      const centres = items.map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
      const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      return {
        headerH: Math.round(header.getBoundingClientRect().height),
        items: items.length,
        spread: centres.length ? Math.max(...centres) - Math.min(...centres) : 0,
        overflow,
      };
    });
    out.widths.push({ w, ...info });
    if ([1920, 1120, 980, 390].includes(w)) await page.screenshot({ path: `qa-tmp-h-${w}.png`, clip: { x: 0, y: 0, width: w, height: 260 } });
  }

  // Mobile drawer
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "/about", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(400);
  await page.locator(".mobile-menu-button").click();
  await page.waitForTimeout(500);
  out.drawer = await page.evaluate(() => {
    const wrap = document.querySelector(".header-nav-wrap");
    const r = wrap.getBoundingClientRect();
    const links = [...wrap.querySelectorAll("a,button")].filter((e) => e.getBoundingClientRect().width > 0).length;
    return { open: wrap.classList.contains("is-open"), top: Math.round(r.top), h: Math.round(r.height), links, scrollable: wrap.scrollHeight > wrap.clientHeight };
  });
  await page.screenshot({ path: "qa-tmp-drawer.png" });
  // click a mode pill inside the drawer -> should navigate home with that mode
  await page.locator(".header-mode-pills .mode-pill").nth(1).click();
  await page.waitForTimeout(700);
  out.afterDrawerMode = await page.evaluate(() => ({
    path: location.pathname,
    drawerOpen: document.querySelector(".header-nav-wrap")?.classList.contains("is-open"),
    activePill: document.querySelector(".mode-pill.is-active")?.innerText?.trim(),
    bodyOverflow: document.body.style.overflow,
  }));

  out.errors = errors.slice(0, 8);
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
