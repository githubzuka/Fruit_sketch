// Shared canvas stroke engine used across all drawing surfaces.
// Supports 9 kid-friendly tools: pencil, brush, crayon, marker, highlighter,
// rainbow, glitter, spray, and eraser.

import { TOOLS } from "./Toolbar";

const RAINBOW_COLORS = ["#e2574c", "#ff9800", "#f7c948", "#4caf50", "#00bcd4", "#5a4db4", "#d9548a"];

export function toolDef(id) {
  return TOOLS.find((item) => item.id === id) ?? TOOLS[0];
}

function makeRand(seedInit) {
  let seed = Math.abs(Math.round(seedInit)) % 233280 || 1;
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

function drawDotPath(context, stroke, width, height) {
  const { points } = stroke;
  context.save();
  context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;
  context.globalAlpha = stroke.alpha ?? 1;
  context.lineWidth = stroke.size;
  context.lineCap = stroke.tool === "highlighter" ? "butt" : "round";
  context.lineJoin = "round";

  if (points.length === 1) {
    context.beginPath();
    context.arc(points[0].x * width, points[0].y * height, stroke.size / 2, 0, Math.PI * 2);
    context.fill();
  } else {
    context.beginPath();
    context.moveTo(points[0].x * width, points[0].y * height);
    points.slice(1).forEach((point) => context.lineTo(point.x * width, point.y * height));
    context.stroke();
  }
  context.restore();
}

function drawCrayon(context, stroke, width, height) {
  const { points } = stroke;
  context.save();
  context.fillStyle = stroke.color;
  const r = Math.max(4, stroke.size * 0.55);

  const stamp = (cx, cy, seed) => {
    const rand = makeRand(seed);
    for (let i = 0; i < 12; i += 1) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r;
      const dotR = 0.9 + rand() * 1.4;
      context.globalAlpha = 0.28 + rand() * 0.45;
      context.beginPath();
      context.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, dotR, 0, Math.PI * 2);
      context.fill();
    }
  };

  for (let i = 0; i < points.length; i += 1) {
    const x1 = points[i].x * width;
    const y1 = points[i].y * height;
    if (i === 0) {
      stamp(x1, y1, x1 * 17 + y1 * 13);
    } else {
      const x0 = points[i - 1].x * width;
      const y0 = points[i - 1].y * height;
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(dist / 3));
      for (let s = 1; s <= steps; s += 1) {
        const t = s / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        stamp(cx, cy, cx * 17 + cy * 13 + s * 31);
      }
    }
  }
  context.restore();
}

function drawRainbow(context, stroke, width, height) {
  const { points } = stroke;
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = stroke.size;

  if (points.length === 1) {
    context.fillStyle = RAINBOW_COLORS[0];
    context.beginPath();
    context.arc(points[0].x * width, points[0].y * height, stroke.size / 2, 0, Math.PI * 2);
    context.fill();
    context.restore();
    return;
  }

  for (let i = 1; i < points.length; i += 1) {
    context.strokeStyle = RAINBOW_COLORS[Math.floor(i / 2) % RAINBOW_COLORS.length];
    context.beginPath();
    context.moveTo(points[i - 1].x * width, points[i - 1].y * height);
    context.lineTo(points[i].x * width, points[i].y * height);
    context.stroke();
  }
  context.restore();
}

function drawStar(context, cx, cy, outerR, innerR) {
  context.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
  context.fill();
}

function drawGlitter(context, stroke, width, height) {
  const { points } = stroke;
  context.save();
  const radius = Math.max(8, stroke.size * 0.9);
  points.forEach((point, i) => {
    const cx = point.x * width;
    const cy = point.y * height;
    const rand = makeRand(cx * 23 + cy * 19 + i * 7);
    const count = i % 2 === 0 ? 4 : 2;
    for (let k = 0; k < count; k += 1) {
      const a = rand() * Math.PI * 2;
      const d = rand() * radius;
      const sx = cx + Math.cos(a) * d;
      const sy = cy + Math.sin(a) * d;
      const sr = 2.2 + rand() * 3.8;
      context.fillStyle = rand() > 0.35 ? stroke.color : "#ffd66b";
      context.globalAlpha = 0.65 + rand() * 0.35;
      if (rand() > 0.45) {
        drawStar(context, sx, sy, sr, sr * 0.45);
      } else {
        context.beginPath();
        context.arc(sx, sy, sr * 0.55, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
  context.restore();
}

function drawSpray(context, stroke, width, height) {
  const { points } = stroke;
  context.save();
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;
  context.globalAlpha = stroke.alpha ?? 0.5;
  const radius = Math.max(6, stroke.size);
  points.forEach((point) => {
    const cx = point.x * width;
    const cy = point.y * height;
    const rand = makeRand(cx * 13 + cy * 7);
    const dots = 14;
    for (let i = 0; i < dots; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = rand() * radius;
      context.beginPath();
      context.arc(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 1.2, 0, Math.PI * 2);
      context.fill();
    }
  });
  context.restore();
}

/** Render one stroke onto a 2D context scaled to (width, height). */
export function drawStroke(context, stroke, width, height) {
  if (!stroke.points.length) return;
  if (stroke.tool === "spray") drawSpray(context, stroke, width, height);
  else if (stroke.tool === "crayon") drawCrayon(context, stroke, width, height);
  else if (stroke.tool === "rainbow") drawRainbow(context, stroke, width, height);
  else if (stroke.tool === "glitter") drawGlitter(context, stroke, width, height);
  else drawDotPath(context, stroke, width, height);
}

/** Paint the complete drawing (strokes + active stroke) with a background. */
export function renderAll(context, strokes, active, width, height, background = null) {
  context.clearRect(0, 0, width, height);
  if (background) {
    context.save();
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.restore();
  }
  strokes.forEach((stroke) => drawStroke(context, stroke, width, height));
  if (active) drawStroke(context, active, width, height);
}

/** Build a new stroke from pointer position and current toolbar settings. */
export function createStroke(tool, color, brushSize, point) {
  const def = toolDef(tool);
  return {
    tool,
    color,
    alpha: def.alpha,
    size: brushSize * def.multiplier,
    points: [point],
  };
}
