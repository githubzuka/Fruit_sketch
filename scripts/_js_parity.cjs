// Compare the JS preprocess tensor + logits with the PyTorch reference for
// the SAME 28x28 QuickDraw image, to find the train/inference mismatch.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = process.cwd();
function loadNpy(name, index) {
  const buf = fs.readFileSync(path.join(ROOT, "FruitSketch_Dataset/_downloads", name + ".npy"));
  const major = buf[6];
  let headerLen, headerStart;
  if (major === 1) { headerLen = buf.readUInt16LE(8); headerStart = 10; }
  else { headerLen = buf.readUInt32LE(8); headerStart = 12; }
  const header = buf.toString("latin1", headerStart, headerStart + headerLen);
  const descr = /'descr':\s*'([^']+)'/.exec(header)[1];
  const shape = /'shape':\s*\(([^)]+)\)/.exec(header)[1].split(",").map((x) => x.trim()).filter(Boolean).map(Number);
  const n = shape[1];
  const dataStart = headerStart + headerLen;
  const stride = descr.includes("f4") ? 4 : 1;
  const off = dataStart + index * n * stride;
  const arr = new Array(n);
  for (let i = 0; i < n; i += 1) arr[i] = stride === 4 ? buf.readFloatLE(off + i * 4) : buf[off + i];
  return arr;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Users\\USER\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe",
  });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(400);

  // 1) js preprocessSource of a 28x28 bitmap upscaled as white-on-black
  const arr = loadNpy("apple", 0);
  const res = await page.evaluate(async (arr) => {
    const mod = await import("/src/ml/fruitPredictor.js");
    const c = document.createElement("canvas");
    c.width = 280; c.height = 280;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(280, 280);
    for (let y = 0; y < 280; y += 1) for (let x = 0; x < 280; x += 1) {
      const v = arr[Math.floor(y / 10) * 28 + Math.floor(x / 10)] || 0;
      const i = (y * 280 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const { tensor } = mod.preprocessDrawingSource(c);
    return Array.from(tensor);
  }, arr);
  fs.writeFileSync(path.join(ROOT, "qa-js-tensor.json"), JSON.stringify(res));
  // render js tensor for a look
  const css = await page.evaluate((t) => {
    const c = document.createElement("canvas"); c.width = 28; c.height = 28;
    const ctx = c.getContext("2d"); const img = ctx.createImageData(28, 28);
    for (let i = 0; i < 784; i += 1) { const v = Math.round(t[i] * 255); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0); return c.toDataURL();
  }, res);
  fs.writeFileSync(path.join(ROOT, "qa-js-tensor.png"), Buffer.from(css.split(",")[1], "base64"));
  console.log("js tensor saved; mean", res.reduce((a, b) => a + b, 0) / 784);
  await browser.close();
})();
