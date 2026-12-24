const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  for (const id of process.argv.slice(2)) {
    const url = `https://api.openverse.org/v1/images/${id}/thumb/`;
    await page.setContent(`<body style="margin:0;background:#222"><img id="x" src="${url}" style="max-width:100vw;max-height:100vh"></body>`);
    await page.waitForTimeout(2500);
    const info = await page.evaluate(() => {
      const i = document.getElementById("x");
      return { w: i.naturalWidth, h: i.naturalHeight };
    });
    console.log(id.slice(0, 8), JSON.stringify(info));
    await page.screenshot({ path: `qa-ref-${id.slice(0, 8)}.png` });
  }
  await browser.close();
})();
