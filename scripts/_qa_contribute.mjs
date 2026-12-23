export default async function run(page, ui) {
  // Sign in through the API so the session cookie is set for localhost:5000.
  const login = await page.evaluate(async () => {
    const r = await fetch("http://localhost:5000/auth/login", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@fruitsketch.com", password: "admin123" }),  
    });
    return { status: r.status, body: await r.json() };
  });

  await page.goto("http://localhost:5173/contribute", { waitUntil: "networkidle" }).catch(() => { });
  await page.waitForTimeout(3000);
  
  const info = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".contribute-fruit-card")];
    return cards.map((c) => {
      const img = c.querySelector("img");
      return {
        name: c.querySelector("strong")?.textContent?.trim(),
        hasImg: Boolean(img),
        src: img ? img.currentSrc || img.src : null,
        loaded: img ? img.complete && img.naturalWidth > 0 : null,
        naturalW: img ? img.naturalWidth : null,
      };
    });
  });

  await page.setViewportSize({ width: 1280, height: 1700 });
  await page.screenshot({ path: "c:/Users/USER/OneDrive/Desktop/set/scripts/_qa_contribute.png", fullPage: true });

  return { login, cardCount: info.length, info };
}
