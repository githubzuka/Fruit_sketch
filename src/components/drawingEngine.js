// Shared canvas stroke engine used by the main DrawingCanvas and the
// contribute DrawingCanvas. Keeps rendering identical across both surfaces
// and supports every tool in the shared Toolbar (pencil, brush, marker,
// spray, eraser).

import { TOOLS } from "./Toolbar";

export function toolDef(id) {
  return TOOLS.find((item) => item.id === id) ?? TOOLS[0];
}

function drawDotPath(context, stroke, width, height) {
  const { points } = stroke;
  context.save();
  context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;
  context.globalAlpha = stroke.alpha ?? 1;
  context.lineWidth = stroke.size;
  context.lineCap = "round";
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
    // Deterministic speckle so redraws are stable.
    let seed = Math.round(cx * 13 + cy * 7);
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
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
  if (stroke.tool === "spray") {
    drawSpray(context, stroke, width, height);
  } else {
    drawDotPath(context, stroke, width, height);
  }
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
