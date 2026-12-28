export default async function run(page, ui) {
  const email = `qa_persist_${Date.now()}@example.com`;
  const events = [];

  page.on("response", async (res) => {
    const url = res.url();
    if (url.includes("/api/auth/")) {
      let body = "";
      try { body = (await res.text()).slice(0, 160); } catch { /* ignore */ }
      events.push({ method: res.request().method(), url: url.replace("https://drawwithuss.vercel.app", ""), status: res.status(), body: body.trim() });
    }
  });

  const answerCaptcha = async () => {
    const q = await page.locator(".captcha-question").innerText();
    const m = q.match(/(\d+)\s*[×+]\s*(\d+)/);
    const ans = q.includes("×") ? Number(m[1]) * Number(m[2]) : Number(m[1]) + Number(m[2]);
    await page.fill('input[aria-label^="Answer"]', String(ans));
    await page.locator('input[aria-label^="Answer"]').blur();
    await page.waitForTimeout(300);
  };

  // Sign up
  await page.goto("https://drawwithuss.vercel.app/signup", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('input[name="name"]', { timeout: 20000 });
  await page.fill('input[name="name"]', "QA Persist " + Date.now().toString().slice(-6));
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "testpass123");
  await page.fill('input[name="confirmPassword"]', "testpass123");
  await answerCaptcha();
  await page.click('button[type="submit"]');
  await page.waitForURL("**/choose", { timeout: 15000 }).catch(() => { });
  events.push({ afterSignup: page.url() });

  // Reload the page: does the session survive?
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  events.push({ afterReloadUrl: page.url() });
  const headerText = await page.locator("header").innerText().catch(() => "");
  events.push({ headerMentionsSignIn: /sign in/i.test(headerText), headerSnippet: headerText.replace(/\s+/g, " ").slice(0, 120) });

  // Check /api/auth/me from inside the page on this fresh load.
  const me = await page.evaluate(async () => {
    const r = await fetch("/api/auth/me", { credentials: "include" });
    return { status: r.status, body: await r.text() };
  });
  events.push({ meAfterReload: me });

  return events;
}
