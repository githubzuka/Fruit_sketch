import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { PencilIcon, EraserIcon, BrushIcon, TrashIcon, UndoIcon } from "./Icons";

const COLORS = [
  { value: "#263238", name: "Ink" },
  { value: "#5a4db4", name: "Purple" },
  { value: "#d9548a", name: "Pink" },
  { value: "#e2574c", name: "Red" },
  { value: "#f1b643", name: "Yellow" },
  { value: "#3d8f6c", name: "Green" },
  { value: "#4a90d6", name: "Blue" },
  { value: "#8d5a3a", name: "Brown" },
];

const TOOLS = [
  { id: "pen", label: "Pencil", multiplier: 1, alpha: 1, Icon: PencilIcon },
  { id: "brush", label: "Brush", multiplier: 2.2, alpha: 1, Icon: BrushIcon },
  { id: "marker", label: "Marker", multiplier: 3.4, alpha: 0.35, Icon: MarkerIcon },
  { id: "eraser", label: "Eraser", multiplier: 2.4, alpha: 1, Icon: EraserIcon },
];

function MarkerIcon(props) {
  return (
    <svg {...P} {...props}>
      <path d="M11.75 3.45 12.55 4.25c.55.55.55 1.45 0 2L8.1 10.7l-2.8-2.8 4.45-4.45c.55-.55 1.45-.55 2 0z" />
      <path d="M4.6 8.6 1.9 11.3l2.8 2.8 2.7-2.7z" />
      <path d="M1.4 15h4.2" />
    </svg>
  );
}

const P = { width: "1em", height: "1em", viewBox: "0 0 16 16", fill: "currentColor", "aria-hidden": "true" };

function drawStroke(context, stroke, width, height) {
  const { points } = stroke;
  if (!points.length) return;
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

export const DrawingCanvas = forwardRef(function DrawingCanvas({ label }, ref) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const redoRef = useRef([]);
  const activeRef = useRef(null);
  const [strokes, setStrokes] = useState([]);
  const [redoCount, setRedoCount] = useState(0);
  const [active, setActive] = useState(null);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(COLORS[0].value);
  const [brushSize, setBrushSize] = useState(6);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
      setSize({ width, height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!context || !size.width) return;
    context.clearRect(0, 0, size.width, size.height);
    strokes.forEach((stroke) => drawStroke(context, stroke, size.width, size.height));
    if (active) drawStroke(context, active, size.width, size.height);
  }, [strokes, active, size]);

  const pointFrom = (event) => {
    const bounds = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    };
  };

  const start = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const toolDef = TOOLS.find((item) => item.id === tool) ?? TOOLS[0];
    const stroke = {
      tool,
      color,
      alpha: toolDef.alpha,
      size: brushSize * toolDef.multiplier,
      points: [pointFrom(event)],
    };
    redoRef.current = [];
    setRedoCount(0);
    activeRef.current = stroke;
    setActive(stroke);
  };

  const move = (event) => {
    if (!activeRef.current) return;
    event.preventDefault();
    const stroke = { ...activeRef.current, points: [...activeRef.current.points, pointFrom(event)] };
    activeRef.current = stroke;
    setActive(stroke);
  };

  const end = () => {
    if (!activeRef.current) return;
    strokesRef.current = [...strokesRef.current, activeRef.current];
    setStrokes(strokesRef.current);
    activeRef.current = null;
    setActive(null);
  };

  const undo = () => {
    if (!strokesRef.current.length) return;
    const removed = strokesRef.current[strokesRef.current.length - 1];
    redoRef.current = [...redoRef.current, removed];
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokes(strokesRef.current);
    setRedoCount(redoRef.current.length);
  };

  const redo = () => {
    if (!redoRef.current.length) return;
    const restored = redoRef.current[redoRef.current.length - 1];
    redoRef.current = redoRef.current.slice(0, -1);
    strokesRef.current = [...strokesRef.current, restored];
    setStrokes(strokesRef.current);
    setRedoCount(redoRef.current.length);
  };

  const clear = () => {
    strokesRef.current = [];
    redoRef.current = [];
    setStrokes([]);
    setRedoCount(0);
    activeRef.current = null;
    setActive(null);
  };

  // Expose a white-background PNG export + clear for the contribute flow.
  useImperativeHandle(ref, () => ({
    toBlob: (type, quality) => {
      const canvas = canvasRef.current;
      if (!canvas) return Promise.reject(new Error("Canvas not ready"));
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const context = exportCanvas.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      context.drawImage(canvas, 0, 0);
      return new Promise((resolve, reject) =>
        exportCanvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))), type, quality),
      );
    },
    clearCanvas: clear,
  }));

  return (
    <div className="contribute-canvas-wrap">
      <div className="contribute-canvas-area">
        <canvas
          ref={canvasRef}
          className={`drawing-surface ${tool === "eraser" ? "is-erasing" : ""}`}
          aria-label={label}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
        {!strokes.length && !active && (
          <div className="canvas-empty-hint" aria-hidden="true"><p>Draw here! ✏️</p></div>
        )}
      </div>
      <aside className="canvas-toolbar">
        <div className="toolbar-group" role="group" aria-label="Drawing tool">
          {TOOLS.map(({ id, label: toolLabel, Icon }) => (
            <button
              type="button"
              key={id}
              className={`toolbar-tool ${tool === id ? "is-selected" : ""}`}
              onClick={() => setTool(id)}
              aria-pressed={tool === id}
              title={toolLabel}
            >
              <Icon />
              <span>{toolLabel}</span>
            </button>
          ))}
        </div>

        <div className="toolbar-group" role="group" aria-label="Pencil color">
          {COLORS.map((swatch) => (
            <button
              type="button"
              key={swatch.value}
              className={`color-swatch ${color === swatch.value ? "is-selected" : ""}`}
              style={{ "--swatch-color": swatch.value }}
              onClick={() => { setColor(swatch.value); if (tool === "eraser") setTool("pen"); }}
              aria-label={`Select ${swatch.name}`}
              aria-pressed={color === swatch.value}
              title={swatch.name}
            />
          ))}
        </div>

        <label className="toolbar-size" htmlFor="contribute-brush-size">
          <span className="control-label">Size <strong>{brushSize}</strong></span>
          <input
            id="contribute-brush-size"
            type="range"
            min="2"
            max="24"
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
          />
        </label>

        <div className="toolbar-actions" role="group" aria-label="Drawing actions">
          <button type="button" onClick={undo} disabled={!strokes.length} title="Undo">
            <UndoIcon /> Undo
          </button>
          <button type="button" onClick={redo} disabled={!redoCount} title="Redo">
            <RedoIcon /> Redo
          </button>
          <button type="button" className="toolbar-clear" onClick={clear} disabled={!strokes.length && !redoCount} title="Clear all">
            <TrashIcon /> Clear
          </button>
        </div>
      </aside>
    </div>
  );
});

function RedoIcon(props) {
  return (
    <svg {...P} {...props}>
      <path fillRule="evenodd" d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z" />
      <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466" />
    </svg>
  );
}
