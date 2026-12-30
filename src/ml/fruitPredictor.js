// Zero-dependency browser inference engine for the 9-fruit CNN trained by
// scripts/train_fruit_cnn.py (matching src/assets/train.py's 9 fruit classes
// and HSV saturation colorfulness analysis).
//
// Detects BOTH colored drawings/photos AND non-colored (pencil/B&W) sketches
// by extracting color-invariant ink strength against the detected background
// instead of naive luminance grayscale (which drops yellow/pink/light colors).

const MODEL_URL = "/model/fruit_cnn.json";

export const FRUIT_META = {
  apple: { label: "Apple", emoji: "🍎", colors: ["red", "green", "yellow"] },
  banana: { label: "Banana", emoji: "🍌", colors: ["yellow", "green"] },
  blackberry: { label: "Blackberry", emoji: "🫐", colors: ["purple", "blue", "dark"] },
  blueberry: { label: "Blueberry", emoji: "🔵", colors: ["blue", "purple"] },
  grapes: { label: "Grapes", emoji: "🍇", colors: ["purple", "green", "red"] },
  pear: { label: "Pear", emoji: "🍐", colors: ["green", "yellow"] },
  pineapple: { label: "Pineapple", emoji: "🍍", colors: ["yellow", "orange", "green"] },
  strawberry: { label: "Strawberry", emoji: "🍓", colors: ["red", "pink"] },
  watermelon: { label: "Watermelon", emoji: "🍉", colors: ["green", "red", "pink"] },
};

let modelPromise = null;

async function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const metaRes = await fetch(MODEL_URL);
      if (!metaRes.ok) throw new Error("Prediction model could not be loaded.");
      const meta = await metaRes.json();
      const binRes = await fetch(meta.weightsFile);
      if (!binRes.ok) throw new Error("Prediction weights could not be loaded.");
      const buf = await binRes.arrayBuffer();
      const weights = new Float32Array(buf);
      return { meta, weights };
    })().catch((err) => {
      modelPromise = null;
      throw err;
    });
  }
  return modelPromise;
}

/* ------------------------------------------------------------------ */
/*  Pure-JS CNN ops (exact match with PyTorch FruitCNN)               */
/* ------------------------------------------------------------------ */

function conv2dRelu(input, inC, H, W, weights, wOff, outC, bOff) {
  const out = new Float32Array(outC * H * W);
  const hw = H * W;
  for (let oc = 0; oc < outC; oc += 1) {
    const bias = weights[bOff + oc];
    const ocBase = oc * hw;
    const wOcBase = wOff + oc * inC * 9;
    for (let y = 0; y < H; y += 1) {
      const y0 = y - 1;
      for (let x = 0; x < W; x += 1) {
        const x0 = x - 1;
        let sum = bias;
        for (let ic = 0; ic < inC; ic += 1) {
          const icBase = ic * hw;
          const wIcBase = wOcBase + ic * 9;
          for (let ky = 0; ky < 3; ky += 1) {
            const iy = y0 + ky;
            if (iy < 0 || iy >= H) continue;
            const rowBase = icBase + iy * W;
            const kRow = wIcBase + ky * 3;
            for (let kx = 0; kx < 3; kx += 1) {
              const ix = x0 + kx;
              if (ix < 0 || ix >= W) continue;
              sum += input[rowBase + ix] * weights[kRow + kx];
            }
          }
        }
        out[ocBase + y * W + x] = sum > 0 ? sum : 0;
      }
    }
  }
  return out;
}

function maxPool2d(input, C, H, W) {
  const outH = Math.floor(H / 2);
  const outW = Math.floor(W / 2);
  const out = new Float32Array(C * outH * outW);
  const inHW = H * W;
  const outHW = outH * outW;
  for (let c = 0; c < C; c += 1) {
    const inBase = c * inHW;
    const outBase = c * outHW;
    for (let y = 0; y < outH; y += 1) {
      const iy = y * 2;
      for (let x = 0; x < outW; x += 1) {
        const ix = x * 2;
        const a = input[inBase + iy * W + ix];
        const b = input[inBase + iy * W + ix + 1];
        const d = input[inBase + (iy + 1) * W + ix];
        const e = input[inBase + (iy + 1) * W + ix + 1];
        out[outBase + y * outW + x] = Math.max(a, b, d, e);
      }
    }
  }
  return { data: out, H: outH, W: outW };
}

function linear(input, inLen, weights, wOff, outLen, bOff, relu = false) {
  const out = new Float32Array(outLen);
  for (let o = 0; o < outLen; o += 1) {
    let sum = weights[bOff + o];
    const row = wOff + o * inLen;
    for (let i = 0; i < inLen; i += 1) {
      sum += input[i] * weights[row + i];
    }
    out[o] = relu ? (sum > 0 ? sum : 0) : sum;
  }
  return out;
}

function softmax(logits) {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i += 1) if (logits[i] > max) max = logits[i];
  const exps = new Float32Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i += 1) {
    const v = Math.exp(logits[i] - max);
    exps[i] = v;
    sum += v;
  }
  for (let i = 0; i < logits.length; i += 1) exps[i] /= sum || 1;
  return exps;
}

function runForward(input28, meta, weights) {
  // Drive the whole network from the exported metadata: any number of
  // Conv3x3 -> ReLU -> MaxPool2x2 blocks followed by Linear -> ReLU -> Linear.
  // Channel counts come from weightShape, so a retrained model (24/48/48,
  // 32/64/64/96, ...) runs in the browser without code changes.
  const layers = meta.layers;
  const firstLinear = layers.findIndex((l) => l.type === "linear");
  const convs = layers.slice(0, firstLinear);
  const [fc1, fc2] = layers.slice(firstLinear);

  let C = 1;
  let H = 28;
  let W = 28;
  let data = input28;
  for (const layer of convs) {
    const outC = layer.weightShape[0];
    const x = conv2dRelu(data, C, H, W, weights, layer.weightOffset, outC, layer.biasOffset);
    const p = maxPool2d(x, outC, H, W);
    data = p.data;
    C = outC;
    H = p.H;
    W = p.W;
  }

  const h = linear(data, fc1.weightShape[1], weights, fc1.weightOffset, fc1.weightShape[0], fc1.biasOffset, true);
  return softmax(linear(h, fc2.weightShape[1], weights, fc2.weightOffset, fc2.weightShape[0], fc2.biasOffset, false));
}

/* ------------------------------------------------------------------ */
/*  HSV Color Analyzer & Color-Invariant Preprocessing                */
/* ------------------------------------------------------------------ */

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 255;
  const v = max * 255;
  return { h, s, v };
}

function classifyColorHue(h, s, v) {
  if (v < 65) return "dark";
  if (s < 42) return "dark";
  if (h < 18 || h >= 342) return "red";
  if (h < 40) return "orange";
  if (h < 70) return "yellow";
  if (h < 165) return "green";
  if (h < 255) return "blue";
  if (h < 305) return "purple";
  return "pink";
}

function sampleBorderBackground(data, width, height) {
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let aSum = 0;
  let count = 0;
  const step = Math.max(1, Math.floor(Math.min(width, height) / 24));

  const add = (x, y) => {
    const i = (y * width + x) * 4;
    rSum += data[i];
    gSum += data[i + 1];
    bSum += data[i + 2];
    aSum += data[i + 3];
    count += 1;
  };

  for (let x = 0; x < width; x += step) {
    add(x, 0);
    add(x, height - 1);
  }
  for (let y = 0; y < height; y += step) {
    add(0, y);
    add(width - 1, y);
  }

  return {
    r: rSum / Math.max(1, count),
    g: gSum / Math.max(1, count),
    b: bSum / Math.max(1, count),
    isTransparent: aSum / Math.max(1, count) < 40,
  };
}

/**
 * Extracts BOTH:
 *   1. A crisp 28x28 color-invariant ink tensor (for colored & non-colored inputs)
 *   2. HSV color analysis (saturation, colorfulness, dominant colors)
 */
function preprocessSource(source) {
  const srcW = source.naturalWidth || source.videoWidth || source.width;
  const srcH = source.naturalHeight || source.videoHeight || source.height;
  if (!srcW || !srcH) throw new Error("Please draw or upload a valid image first.");

  const workSize = 224;
  const scale = Math.min(workSize / srcW, workSize / srcH);
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const workCanvas = document.createElement("canvas");
  workCanvas.width = w;
  workCanvas.height = h;
  const wctx = workCanvas.getContext("2d", { willReadFrequently: true });
  wctx.drawImage(source, 0, 0, w, h);

  const imgData = wctx.getImageData(0, 0, w, h);
  const { data } = imgData;
  const bg = sampleBorderBackground(data, w, h);

  const ink = new Float32Array(w * h);
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let inkPixels = 0;
  let satSum = 0;
  let colorfulPixels = 0;
  const colorCounts = {};

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      let strength = 0;
      if (bg.isTransparent) {
        // Transparent drawing canvas: alpha captures every color (yellow, pink, white, black, etc.)
        strength = a / 255;
      } else {
        // Opaque uploaded image/photo: measure Euclidean RGB distance + max channel diff from bg
        const dr = r - bg.r;
        const dg = g - bg.g;
        const db = b - bg.b;
        const euclid = Math.sqrt(dr * dr + dg * dg + db * db) / 441.67;
        const maxCh = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db)) / 255;
        const blended = euclid * 0.55 + maxCh * 0.45;
        // Suppress mild JPEG/background noise while keeping bright yellow/pastel strokes crisp
        strength = Math.max(0, Math.min(1, (blended - 0.08) / 0.42));
        if (a < 25) strength = 0;
      }

      ink[y * w + x] = strength;

      if (strength > 0.16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        const hsv = rgbToHsv(r, g, b);
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        satSum += hsv.s;
        // Count genuinely colorful pixels (avoids false positives on dark charcoal/pencil strokes)
        if (hsv.s > 40 && chroma > 32 && hsv.v > 80) colorfulPixels += 1;
        const bucket = classifyColorHue(hsv.h, hsv.s, hsv.v);
        colorCounts[bucket] = (colorCounts[bucket] || 0) + 1;
        inkPixels += 1;
      }
    }
  }

  if (inkPixels < 12 || maxX < minX || maxY < minY) {
    throw new Error("The canvas looks empty — draw something or upload a clearer image first!");
  }

  const meanSaturation = satSum / Math.max(1, inkPixels);
  const colorfulRatio = colorfulPixels / Math.max(1, inkPixels);
  // Matches train.py Step 4 (> 40 HSV saturation), guarded against dark neutral ink
  const isColorful = colorfulRatio > 0.25 && meanSaturation > 40;

  const dominantColors = Object.entries(colorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);

  // Build normalized tight-cropped square canvas padded for QuickDraw 28x28 format
  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const fillRatio = inkPixels / Math.max(1, cropW * cropH);

  // If the input is a solid filled drawing or real photo (e.g. a red apple photo),
  // extract its crisp Sobel outline so the QuickDraw outline CNN sees the exact
  // fruit contour (shape + stem + leaf) instead of a solid white blob.
  let finalInk = ink;
  if (fillRatio > 0.36) {
    // Light 3x3 smoothing first so specular highlights / skin texture on real photos
    // don't turn into speckled dots inside the outline.
    const smooth = new Float32Array(w * h);
    for (let y = Math.max(1, minY - 1); y < Math.min(h - 1, maxY + 1); y += 1) {
      for (let x = Math.max(1, minX - 1); x < Math.min(w - 1, maxX + 1); x += 1) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky += 1) {
          for (let kx = -1; kx <= 1; kx += 1) {
            sum += ink[(y + ky) * w + (x + kx)];
          }
        }
        smooth[y * w + x] = sum / 9;
      }
    }
    const edges = new Float32Array(w * h);
    let maxEdge = 0;
    for (let y = Math.max(1, minY - 1); y < Math.min(h - 1, maxY + 1); y += 1) {
      for (let x = Math.max(1, minX - 1); x < Math.min(w - 1, maxX + 1); x += 1) {
        const at = (yy, xx) => smooth[yy * w + xx];
        const gx = -at(y - 1, x - 1) - 2 * at(y, x - 1) - at(y + 1, x - 1)
                 + at(y - 1, x + 1) + 2 * at(y, x + 1) + at(y + 1, x + 1);
        const gy = -at(y - 1, x - 1) - 2 * at(y - 1, x) - at(y - 1, x + 1)
                 + at(y + 1, x - 1) + 2 * at(y + 1, x) + at(y + 1, x + 1);
        const mag = Math.sqrt(gx * gx + gy * gy);
        edges[y * w + x] = mag;
        if (mag > maxEdge) maxEdge = mag;
      }
    }
    if (maxEdge > 0.05) {
      const inv = 1 / maxEdge;
      for (let i = 0; i < edges.length; i += 1) {
        const v = Math.min(1, Math.pow(edges[i] * inv, 0.72) * 1.35);
        edges[i] = v > 0.22 ? v : 0;
      }
      finalInk = edges;
    }
  }

  const maxDim = Math.max(cropW, cropH);
  // QuickDraw training bitmaps are normalised so the drawing's longest side
  // fills 26 of the 28 pixels (1px margin each side) — match that here, or
  // every browser drawing arrives ~24% smaller than anything the CNN saw.
  const padFactor = 26 / 28;
  const sqSize = Math.max(16, Math.round(maxDim / padFactor));
  const offX = Math.floor((sqSize - cropW) / 2);
  const offY = Math.floor((sqSize - cropH) / 2);

  // Render clean white-ink-on-black square image
  const sqCanvas = document.createElement("canvas");
  sqCanvas.width = sqSize;
  sqCanvas.height = sqSize;
  const sctx = sqCanvas.getContext("2d");
  const sqImg = sctx.createImageData(sqSize, sqSize);
  for (let y = 0; y < cropH; y += 1) {
    for (let x = 0; x < cropW; x += 1) {
      const val = Math.round(Math.min(1, finalInk[(minY + y) * w + (minX + x)] * 1.15) * 255);
      const di = ((y + offY) * sqSize + (x + offX)) * 4;
      sqImg.data[di] = val;
      sqImg.data[di + 1] = val;
      sqImg.data[di + 2] = val;
      sqImg.data[di + 3] = 255;
    }
  }
  sctx.putImageData(sqImg, 0, 0);

  // Smooth downsample to 28x28
  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = 28;
  finalCanvas.height = 28;
  const fctx = finalCanvas.getContext("2d", { willReadFrequently: true });
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = "high";
  fctx.fillStyle = "#000";
  fctx.fillRect(0, 0, 28, 28);
  fctx.drawImage(sqCanvas, 0, 0, 28, 28);

  const fData = fctx.getImageData(0, 0, 28, 28).data;
  const tensor = new Float32Array(28 * 28);
  let peak = 0;
  for (let i = 0; i < 28 * 28; i += 1) {
    const v = fData[i * 4] / 255;
    tensor[i] = v;
    if (v > peak) peak = v;
  }
  // Contrast-normalize lightly so thin pencil strokes stay strong
  if (peak > 0.15) {
    const inv = 1 / peak;
    for (let i = 0; i < tensor.length; i += 1) {
      tensor[i] = Math.min(1, Math.pow(tensor[i] * inv, 0.85));
    }
  }

  return {
    tensor,
    colorAnalysis: {
      isColorful,
      label: isColorful ? "Colorful" : "Non-colored / Sketch",
      meanSaturation: Math.round(meanSaturation * 10) / 10,
      dominantColors,
      dominantColorLabel: formatColorLabel(dominantColors, isColorful),
      colorfulRatio,
    },
  };
}

function formatColorLabel(colors, isColorful) {
  if (!isColorful || !colors.length) return "Monochrome / Grayscale";
  const nice = colors.filter((c) => c !== "dark");
  if (!nice.length) return "Mostly Dark / Ink";
  return nice.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(" & ");
}

export function drawingLevelFor(scorePct) {
  if (scorePct >= 85) return { level: "Master Artist", levelEmoji: "🏆" };
  if (scorePct >= 70) return { level: "Rising Artist", levelEmoji: "🎨" };
  if (scorePct >= 45) return { level: "Explorer", levelEmoji: "⭐" };
  return { level: "Beginner", levelEmoji: "🌱" };
}

/**
 * Generates rating tier, Drawing Level + encouraging feedback message based on
 * confidence % and optional target fruit match.
 */
export function ratePrediction({ confidencePct, predictedClass, targetClass = null, isColorful = false }) {
  const predictedLabel = FRUIT_META[predictedClass]?.label ?? predictedClass;
  const normTarget = targetClass ? String(targetClass).toLowerCase().trim() : null;
  const targetLabel = normTarget ? (FRUIT_META[normTarget]?.label ?? targetClass) : null;
  const matchedTarget = normTarget ? predictedClass === normTarget : null;
  const { level, levelEmoji } = drawingLevelFor(confidencePct);

  let tier = "bad";
  let rating = "Needs Practice";
  let emoji = "🌱";
  let message = "";

  if (matchedTarget === false) {
    if (confidencePct >= 60) {
      tier = "practice";
      rating = "Keep Practicing";
      emoji = "💪";
      message = `Good effort! Your drawing looked more like a ${predictedLabel} (${confidencePct}%). You're drawing nicely — more practice on ${targetLabel} can make your drawing level even better!`;
    } else {
      tier = "bad";
      rating = "Needs Practice";
      emoji = "🌱";
      message = `Nice try! You're drawing nicely — more practice can make your drawing level even better. Try making your ${targetLabel} outline bolder and clearer!`;
    }
  } else if (confidencePct >= 80) {
    tier = "excellent";
    rating = "Excellent";
    emoji = "🌟";
    message = matchedTarget
      ? `Yeah, you made it right! Your ${targetLabel} looks amazing${isColorful ? " with those bright colors" : ""} — keep practicing to make your drawing level even stronger!`
      : `Yeah, you made it right! That clearly looks like a ${predictedLabel} — more practice will make your drawing level even better!`;
  } else if (confidencePct >= 55) {
    tier = "good";
    rating = "Good";
    emoji = "👍";
    message = matchedTarget
      ? `Yeah, you made it right! More practice can make your ${targetLabel} even better and raise your drawing level — you're doing awesome!`
      : `Yeah, you made it right! It looks like a ${predictedLabel} — more practice can make your drawing level even better!`;
  } else if (confidencePct >= 30) {
    tier = "practice";
    rating = "Keep Practicing";
    emoji = "💪";
    message = matchedTarget
      ? `Yeah, you're getting close! More practice can make your ${targetLabel} even better and boost your drawing level!`
      : `You're drawing nicely — more practice can make your drawing level even better! Try adding clearer curves and fun details.`;
  } else {
    tier = "bad";
    rating = "Needs Practice";
    emoji = "🌱";
    message = `Great start! Every artist begins here — more practice will make your drawing level grow fast. Try a bigger, simpler outline right in the center!`;
  }

  return {
    tier,
    rating,
    emoji,
    level,
    levelEmoji,
    message,
    matchedTarget,
    targetLabel,
  };
}

/**
 * Concrete "make it even better" coaching tips tailored to the drawing:
 * colour, saturation, stroke feedback and fruit-specific guidance.
 */
export function buildCoachingTips({ evaluation, colorAnalysis, targetFruit }) {
  const tips = [];
  const { isColorful, meanSaturation, dominantColors = [] } = colorAnalysis || {};
  const label = evaluation.targetLabel || (FRUIT_META[targetFruit]?.label ?? "fruit");

  if (!isColorful) {
    tips.push(
      `Add colour! Pick the paint bucket / colour palette and fill your ${label} with bright, juicy colours — colourful drawings score higher and look amazing.`,
    );
  } else if (meanSaturation < 90) {
    tips.push("Your colours are a bit soft — use richer, more saturated colours so they pop off the page.");
  } else {
    tips.push(`Great colours (${dominantColors.filter((c) => c !== "dark").join(" & ") || "bright"}) — add gentle shading on one side for extra depth.`);
  }

  if (evaluation.matchedTarget === false) {
    tips.push(`Make the ${label} outline bigger and clearer, right in the centre, with its signature shape so it is easier to recognise.`);
  } else if (evaluation.tier === "good" || evaluation.tier === "practice") {
    tips.push(`Thicken the main outline of your ${label} a little and add the small details (stem, leaf, seeds, shine) to lift your score.`);
  } else {
    tips.push("Excellent outline! Try adding highlights, a shadow and a clean background to push your drawing to master level.");
  }

  tips.push("Keep practising — redraw the same fruit and compare your score to watch yourself improve.");
  return tips.slice(0, 4);
}

/**
 * Predicts a fruit from a <canvas>, <img>, or ImageBitmap.
 * Works on BOTH colored AND non-colored drawings/images.
 */
export async function predictFruitFromElement(source, options = {}) {
  const { targetFruit = null } = options;
  const [{ meta, weights }, { tensor, colorAnalysis }] = await Promise.all([
    loadModel(),
    Promise.resolve().then(() => preprocessSource(source)),
  ]);

  const rawProbs = runForward(tensor, meta, weights);
  const probs = new Float32Array(rawProbs);

  // Color-aware boost/dampening when the drawing/photo is genuinely colorful:
  // helps colorful fruit drawings & photos (e.g. a bright red apple photo vs
  // a blue blueberry) without hurting non-colored sketches.
  const chromaticColors = colorAnalysis.dominantColors.filter((c) => c !== "dark");
  if (colorAnalysis.isColorful && chromaticColors.length > 0) {
    const strongColor = colorAnalysis.colorfulRatio > 0.55;
    const matchBoost = strongColor ? 1.45 : 1.18;
    const missFactor = strongColor ? 0.65 : 0.92;
    let sum = 0;
    for (let i = 0; i < meta.classes.length; i += 1) {
      const cls = meta.classes[i];
      const expected = FRUIT_META[cls]?.colors ?? [];
      const hasColorMatch = chromaticColors.some((c) => expected.includes(c));
      probs[i] *= hasColorMatch ? matchBoost : missFactor;
      sum += probs[i];
    }
    for (let i = 0; i < probs.length; i += 1) probs[i] /= sum || 1;
  }

  const ranked = meta.classes
    .map((cls, idx) => ({
      id: cls,
      label: FRUIT_META[cls]?.label ?? cls,
      emoji: FRUIT_META[cls]?.emoji ?? "🍎",
      probability: probs[idx],
      confidencePct: Math.round(probs[idx] * 100),
    }))
    .sort((a, b) => b.probability - a.probability);

  const top = ranked[0];
  const evaluation = ratePrediction({
    confidencePct: top.confidencePct,
    predictedClass: top.id,
    targetClass: targetFruit,
    isColorful: colorAnalysis.isColorful,
  });

  return {
    predicted: top,
    top3: ranked.slice(0, 3),
    all: ranked,
    colorAnalysis,
    evaluation,
    modelAccuracy: meta.valAccuracy,
  };
}

export { preprocessSource as preprocessDrawingSource };

/**
 * Helper to predict from an uploaded File / Blob (PNG, JPG, WEBP).
 */
export async function predictFruitFromFile(file, options = {}) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image file."));
      el.src = url;
    });
    return await predictFruitFromElement(img, options);
  } finally {
    URL.revokeObjectURL(url);
  }
}
