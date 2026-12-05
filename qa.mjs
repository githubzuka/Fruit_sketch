export default async function run(page) {
  await page.goto('http://[::1]:5173/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'c:/Users/admin/Desktop/set/shot_home.png' });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  return { errors };
}
