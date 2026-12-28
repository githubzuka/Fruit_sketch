export default async function run(page) {
  const out = { errors: [], reqs: [] };
  page.on("pageerror", (e) => out.errors.push(String(e.stack || e.message || e).slice(0, 600)));
  page.on("console", (m) => { if (m.type() === "error") out.errors.push("console: " + m.text().slice(0, 400)); });
  page.on("response", (r) => { if (r.url().includes("/api/")) out.reqs.push({ url: r.url().replace("http://127.0.0.1:4173", ""), status: r.status() }); });
  page.on("requestfailed", (r) => out.reqs.push({ failed: r.url().replace("http://127.0.0.1:4173", ""), err: r.failure()?.errorText }));

  await page.goto("http://127.0.0.1:4173/choose", { waitUntil: "domcontentloaded", timeout: 20000 });
  await page.waitForTimeout(2000);
  out.rootChildren = await page.evaluate(() => document.getElementById("root")?.children.length);
  out.html = await page.evaluate(() => document.getElementById("root")?.innerHTML?.slice(0, 300));
  out.readyState = await page.evaluate(() => document.readyState);
  return out;
}
