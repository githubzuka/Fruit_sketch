import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { DownloadIcon } from "./Icons";
import Toolbar from "./Toolbar";
import { createStroke, drawStroke } from "./drawingEngine";

const INITIAL_COLOR = "#263238";

export const DrawingCanvas = forwardRef(function DrawingCanvas(
  {
    label,
    referenceSrc = null,
    referenceName = "",
    onStrokeCountChange = () => { },
    sidebarTop = null,
    sidebarBottom = null,
  },
  ref,
) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const redoRef = useRef([]);
  const activeRef = useRef(null);
  const toastTimer = useRef(null);

  const [strokes, setStrokes] = useState([]);
  const [redoCount, setRedoCount] = useState(0);
  const [active, setActive] = useState(null);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(INITIAL_COLOR);
  const [customColor, setCustomColor] = useState(INITIAL_COLOR);
  const [brushSize, setBrushSize] = useState(6);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [showGuide, setShowGuide] = useState(false);
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState(false);

  const showToast = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1800);
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);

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
    if (!context || !size.width || !size.height) return;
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
    const stroke = createStroke(tool, color, brushSize, pointFrom(event));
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
    onStrokeCountChange(strokesRef.current.length);
    activeRef.current = null;
    setActive(null);
  };

  const undo = () => {
    if (!strokesRef.current.length) return;
    showToast("Undid last stroke");
    const removed = strokesRef.current[strokesRef.current.length - 1];
    redoRef.current = [...redoRef.current, removed];
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokes(strokesRef.current);
    setRedoCount(redoRef.current.length);
    onStrokeCountChange(strokesRef.current.length);
  };

  const redo = () => {
    if (!redoRef.current.length) return;
    const restored = redoRef.current[redoRef.current.length - 1];
    redoRef.current = redoRef.current.slice(0, -1);
    strokesRef.current = [...strokesRef.current, restored];
    setStrokes(strokesRef.current);
    setRedoCount(redoRef.current.length);
    onStrokeCountChange(strokesRef.current.length);
  };

  const clear = () => {
    if (!strokesRef.current.length && !redoRef.current.length) return;
    showToast("Canvas cleared");
    strokesRef.current = [];
    redoRef.current = [];
    setStrokes([]);
    setRedoCount(0);
    onStrokeCountChange(0);
    activeRef.current = null;
    setActive(null);
  };

  const exportWhitePng = (type = "image/png", quality) => {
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
  };

  const savePng = async () => {
    if (!strokesRef.current.length) return;
    try {
      const blob = await exportWhitePng("image/png");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeName = (referenceName || "sketch").toLowerCase().replace(/[^a-z0-9-]+/g, "-");
      link.href = url;
      link.download = `${safeName}-sketch.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSaved(true);
      showToast("Saved PNG");
      setTimeout(() => setSaved(false), 1800);
    } catch {
      showToast("Could not export PNG");
    }
  };

  // Keyboard shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Y redo, P/B/M/S/E tools
  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const lower = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && lower === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && lower === "y") {
        event.preventDefault();
        redo();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (lower === "p") setTool("pen");
      if (lower === "b") setTool("brush");
      if (lower === "m") setTool("marker");
      if (lower === "s") setTool("spray");
      if (lower === "e") setTool("eraser");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useImperativeHandle(ref, () => ({
    toBlob: (type, quality) => exportWhitePng(type, quality),
    clearCanvas: clear,
    getStrokeCount: () => strokesRef.current.length,
  }));

  return (
    <div className="contribute-canvas-wrap">
      <div className="contribute-canvas-area">
        {referenceSrc && showGuide && (
          <img
            src={referenceSrc}
            alt=""
            aria-hidden="true"
            className="canvas-trace-guide"
            draggable="false"
          />
        )}
        <canvas
          ref={canvasRef}
          className={`drawing-surface ${tool === "eraser" ? "is-erasing" : ""}`}
          aria-label={label}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
        {toast && <div className="canvas-toast" role="status">{toast}</div>}
        {!strokes.length && !active && (
          <div className="canvas-empty-hint" aria-hidden="true">
            <p>{referenceName ? `Sketch your ${referenceName} here! ✏️` : "Draw here! ✏️"}</p>
          </div>
        )}
      </div>

      <aside className="contribute-tools-panel">
        <div className="sidebar-heading">
          <strong>Drawing tools</strong>
          <span>{strokes.length} {strokes.length === 1 ? "stroke" : "strokes"}</span>
        </div>

        {sidebarTop}

        {referenceSrc && (
          <label className="trace-guide-toggle">
            <input
              type="checkbox"
              checked={showGuide}
              onChange={(event) => setShowGuide(event.target.checked)}
            />
            <span>Show trace guide on canvas</span>
          </label>
        )}

        <Toolbar
          tool={tool}
          onToolChange={setTool}
          color={color}
          onColorChange={(value) => {
            setColor(value);
            if (tool === "eraser") setTool("pen");
          }}
          customColor={customColor}
          onCustomColorChange={setCustomColor}
          brushSize={brushSize}
          onBrushSizeChange={setBrushSize}
          onUndo={undo}
          onRedo={redo}
          canUndo={strokes.length > 0}
          canRedo={redoCount > 0}
          onClear={clear}
          canClear={strokes.length > 0 || redoCount > 0}
          compact
        />

        <div className="canvas-actions">
          <button
            type="button"
            className="save-button"
            onClick={savePng}
            disabled={!strokes.length}
          >
            <DownloadIcon /> {saved ? "Saved ✓" : "Save PNG"}
          </button>
        </div>

        {sidebarBottom}
      </aside>
    </div>
  );
});
