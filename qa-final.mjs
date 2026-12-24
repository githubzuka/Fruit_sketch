// QA: header alignment at widths + guest trial (3 drawings) + contribute for guests.
export default async function run(page) {
  const base = "http://127.0.0.1:5173";
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 140)); });

  const widths = [1920, 1440, 1280, 1120, 980, 768, 390];
  const headerInfo = [];
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".app-header");
    await page.waitForTimeout(350);
    const info = await page.evaluate(() => {
      const header = document.querySelector(".app-header");
      const items = [...document.querySelectorAll(".app-header .brand-panel, .app-header .nav-tile, .app-header .header-link, .app-header .auth-action, .app-header .mobile-menu-button")]
        .filter((e) => e.getBoundingClientRect().width > 0);
      const centres = [...new Set(items.map((e) => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2)))];
      const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      return {
        headerH: Math.round(header.getBoundingClientRect().height),
        items: items.length,
        centreSpread: centres.length ? Math.max(...centres) - Math.min(...centres) : 0,
        overflow,
      };
    });
    headerInfo.push({ w, ...info });
    if (w === 1920 || w === 1280 || w === 768) {
      await page.screenshot({ path: `qa-h-${w}.png` });
    }
  }

  // Guest trial: 3 drawings then signup gate
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => localStorage.removeItem("fs_guest_draws"));
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(400);
  const banner = await page.evaluate(() => document.querySelector(".guest-trial-banner")?.innerText?.trim() || null);

  let drawn = 0;
  for (let i = 0; i < 3; i += 1) {
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(400);
    // mode -> training
    await page.getByRole("button", { name: /Training mode/ }).click();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: /Apple/ }).first().click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Start Drawing/ }).click();
    await page.waitForTimeout(500);
    const box = await page.locator(".drawing-surface").boundingBox();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Submit drawing/ }).click();
    await page.waitForTimeout(500);
    drawn += 1;
  }
  const afterTrial = await page.evaluate(() => ({
    gate: !!document.querySelector(".auth-gate-card"),
    gateText: document.querySelector(".auth-gate-card h2")?.innerText || null,
  }));
  await page.screenshot({ path: "qa-guest-gate.png" });

  // Contribute as guest
  await page.goto(base + "/contribute", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".contribute-fruit-card", { timeout: 15000 });
  await page.waitForTimeout(600);
  const contrib = await page.evaluate(() => ({
    cards: document.querySelectorAll(".contribute-fruit-card").length,
    photos: [...document.querySelectorAll(".contribute-fruit-card img")].filter((i) => i.complete && i.naturalWidth > 0).length,
  }));
  await page.screenshot({ path: "qa-guest-contribute.png" });

  return { headerInfo, banner, drawn, afterTrial, contrib, errors: errors.slice(0, 6) };
}
