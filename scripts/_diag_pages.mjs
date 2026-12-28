export default async function run(page) {
  const routes = ["/", "/fruits", "/design", "/about", "/contact", "/login", "/signup", "/choose", "/contribute", "/profile", "/parent"];
  const out = {};
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e.message || e).slice(0, 200)));
  for (const r of routes) {
    errs.length = 0;
    await page.goto("http://127.0.0.1:4173" + r, { waitUntil: "domcontentloaded", timeout: 20000 }).catch((e) => errs.push("goto:" + e.message));
    await page.waitForTimeout(1200);
    const info = await page.evaluate(() => ({
      children: document.getElementById("root")?.children.length ?? -1,
      chars: document.body.innerText.length,
      title: document.title,
    }));
    out[r] = { ...info, errors: [...errs] };
  }
  return out;
}
