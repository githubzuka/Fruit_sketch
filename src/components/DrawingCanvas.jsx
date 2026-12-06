import { useEffect, useRef, useState } from "react";
import { PencilIcon, EraserIcon, BrushIcon, TrashIcon, UndoIcon, DownloadIcon } from "./Icons";

const COLORS = ["#263238", "#f06b55", "#f1b643", "#4e9a72", "#5b70d6", "#a267b5"];

function drawStroke(context, stroke, width, height) {
  const { points } = stroke;
  if (!points.length) return;

  context.save();
  context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;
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

function ToolIcon({ tool }) {
  if (tool === "eraser") return <EraserIcon />;
  if (tool === "brush") return <BrushIcon />;
  if (tool === "clear") return <TrashIcon />;
  return <PencilIcon />;
}

export default function DrawingCanvas({
  title = "Your drawing space",
  mode,
  fruit,
  onStrokeCountChange = () => {},
  children,
}) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const activeStrokeRef = useRef(null);
  const [strokes, setStrokes] = useState([]);
  const [activeStroke, setActiveStroke] = useState(null);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [brushSize, setBrushSize] = useState(6);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const showToast = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1800);
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const pixelRatio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.getContext("2d").setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      setCanvasSize({ width, height });
    });

    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!context || !canvasSize.width || !canvasSize.height) return;

    context.clearRect(0, 0, canvasSize.width, canvasSize.height);
    strokes.forEach((stroke) => drawStroke(context, stroke, canvasSize.width, canvasSize.height));
    if (activeStroke) drawStroke(context, activeStroke, canvasSize.width, canvasSize.height);
  }, [strokes, activeStroke, canvasSize]);

  const pointFromEvent = (event) => {
    const bounds = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    };
  };

  const startStroke = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const stroke = {
      tool,
      color,
      size: brushSize * (tool === "brush" ? 1.6 : 1),
      points: [pointFromEvent(event)],
    };
    activeStrokeRef.current = stroke;
    setActiveStroke(stroke);
  };

  const continueStroke = (event) => {
    if (!activeStrokeRef.current) return;
    event.preventDefault();
    const stroke = {
      ...activeStrokeRef.current,
      points: [...activeStrokeRef.current.points, pointFromEvent(event)],
    };
    activeStrokeRef.current = stroke;
    setActiveStroke(stroke);
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    const finishedStroke = activeStrokeRef.current;
    strokesRef.current = [...strokesRef.current, finishedStroke];
    setStrokes(strokesRef.current);
    onStrokeCountChange(strokesRef.current.length);
    activeStrokeRef.current = null;
    setActiveStroke(null);
  };

  const undo = () => {
    if (!strokesRef.current.length) return;
    showToast("Undid last stroke");
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokes(strokesRef.current);
    onStrokeCountChange(strokesRef.current.length);
  };

  const clear = () => {
    if (!strokesRef.current.length) return;
    showToast("Canvas cleared");
    strokesRef.current = [];
    setStrokes([]);
    onStrokeCountChange(0);
    activeStrokeRef.current = null;
    setActiveStroke(null);
  };

  const savePng = () => {
    const source = canvasRef.current;
    if (!source) return;
    const out = document.createElement("canvas");
    out.width = source.width;
    out.height = source.height;
    const context = out.getContext("2d");
    context.fillStyle = "#fff3f1";
    context.fillRect(0, 0, out.width, out.height);
    context.drawImage(source, 0, 0);
    out.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${fruit.name.toLowerCase()}-sketch.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    }, "image/png");
  };

  const previewSize = Math.min(26, brushSize * (tool === "brush" ? 1.6 : 1));

  // Keyboard shortcuts: Ctrl/Cmd+Z undo, P pencil, E eraser, B brush
  useEffect(() => {
    const onKey = (event) => {
      if (event.target.tagName === "INPUT") return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undo();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "p") setTool("pen");
      if (key === "e") setTool("eraser");
      if (key === "b") setTool("brush");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="drawing-card" aria-label={title}>
      <div className="canvas-area">
        <canvas
          ref={canvasRef}
          className={`drawing-surface ${tool === "eraser" ? "is-erasing" : ""}`}
          aria-label={`${fruit.name} drawing canvas. Use a mouse, touch, or stylus to draw.`}
          onPointerDown={startStroke}
          onPointerMove={continueStroke}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
        {toast && <div className="canvas-toast" role="status">{toast}</div>}
        {!strokes.length && !activeStroke && (
          <div className="canvas-empty-hint" aria-hidden="true">
            <p>Draw your {fruit.name} here!</p>
          </div>
        )}
      </div>

      <aside className="canvas-side-panel">
        <div className="sidebar-heading">
          <strong>Drawing tools</strong>
          <span>{strokes.length} {strokes.length === 1 ? "stroke" : "strokes"}</span>
        </div>
        <div className="tool-toggle" role="group" aria-label="Drawing tool">
          {["pen", "eraser", "brush"].map((item) => (
            <button
              type="button"
              key={item}
              className={tool === item ? "tool-button is-selected" : "tool-button"}
              onClick={() => setTool(item)}
              aria-pressed={tool === item}
              aria-label={item === "pen" ? "Pencil" : item === "eraser" ? "Eraser" : "Brush"}
              title={item === "pen" ? "Pencil (P)" : item === "eraser" ? "Eraser (E)" : "Brush (B)"}
            >
              <ToolIcon tool={item} />
            </button>
          ))}
        </div>

        {mode === "practice" ? (
          <div className="reference-image">
            <fruit.Art />
          </div>
        ) : (
          <div className={`challenge-target challenge-${mode}`}>
            <span aria-hidden="true">{mode === "test" ? "Draw this fruit:" : "Surprise fruit:"}</span>
            <strong>{fruit.name}</strong>
            {mode === "test" && <small>Draw it from memory!</small>}
          </div>
        )}

        <div className="fruit-name-label">{fruit.name}</div>

        <div className="canvas-options">
          <div className="color-control">
            <span className="control-label">Choose a color</span>
            <div className="color-swatches" role="group" aria-label="Pencil color">
              {COLORS.map((swatch) => (
                <button
                  type="button"
                  key={swatch}
                  className={`color-swatch ${color === swatch ? "is-selected" : ""}`}
                  style={{ "--swatch-color": swatch }}
                  onClick={() => {
                    setColor(swatch);
                    setTool("pen");
                  }}
                  aria-label={`Select ${swatch} pencil`}
                  aria-pressed={color === swatch}
                />
              ))}
            </div>
          </div>
          <label className="size-control" htmlFor="brush-size">
            <span className="control-label">
              <span>Brush size</span>
              <span className="brush-preview-box" aria-hidden="true">
                <span
                  className="brush-preview"
                  style={{ width: previewSize, height: previewSize, background: tool === "eraser" ? "#d6d6d6" : color }}
                />
              </span>
              <strong>{brushSize}</strong>
            </span>
            <input
              id="brush-size"
              type="range"
              min="2"
              max="18"
              value={brushSize}
              onChange={(event) => setBrushSize(Number(event.target.value))}
            />
          </label>
        </div>

        <div className="canvas-actions">
          <button type="button" onClick={undo} disabled={!strokes.length}><UndoIcon /> Undo</button>
          <button type="button" onClick={clear} disabled={!strokes.length}><TrashIcon /> Clear</button>
          <button type="button" className="save-button" onClick={savePng} disabled={!strokes.length}>
            <DownloadIcon /> {saved ? "Saved ✓" : "Save"}
          </button>
        </div>
        {children}
      </aside>
    </section>
  );
}
