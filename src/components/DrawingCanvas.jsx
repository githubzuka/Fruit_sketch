import { useEffect, useRef, useState } from "react";
import { DownloadIcon } from "./Icons";
import Toolbar from "./Toolbar";
import MatchPopup from "./MatchPopup";
import { createStroke, drawStroke } from "./drawingEngine";

const INITIAL_COLOR = "#263238";

export default function DrawingCanvas({
  title = "Your drawing space",
  mode,
  fruit,
  submitted = false,
  onStrokeCountChange = () => { },
  children,
}) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const redoRef = useRef([]);
  const activeStrokeRef = useRef(null);
  const [strokes, setStrokes] = useState([]);
  const [redoCount, setRedoCount] = useState(0);
  const [activeStroke, setActiveStroke] = useState(null);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(INITIAL_COLOR);
  const [customColor, setCustomColor] = useState(INITIAL_COLOR);
  const [brushSize, setBrushSize] = useState(6);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState(false);
  const toastTimer = useRef(null);
  const [checking, setChecking] = useState(false);

  // The score card opens on Submit or Guess, and closes when the drawing changes.
  useEffect(() => setChecking(false), [strokes]);
  useEffect(() => {
    if (submitted) setChecking(true);
  }, [submitted]);

  const showToast = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1800);
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);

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
    const stroke = createStroke(tool, color, brushSize, pointFromEvent(event));
    redoRef.current = [];
    setRedoCount(0);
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
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    setStrokes(strokesRef.current);
    onStrokeCountChange(strokesRef.current.length);
    activeStrokeRef.current = null;
    setActiveStroke(null);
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
    if (!strokesRef.current.length) return;
    showToast("Canvas cleared");
    strokesRef.current = [];
    redoRef.current = [];
    setStrokes([]);
    setRedoCount(0);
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

  return (
    <section className="drawing-card" aria-label={title}>
      <div className="canvas-area" style={{ position: "relative" }}>
        {checking && <MatchPopup canvasRef={canvasRef} target={fruit.name} onClose={() => setChecking(false)} />}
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
          canClear={strokes.length > 0}
          compact
        />

        <div className="canvas-actions">
          <button type="button" className="save-button" onClick={savePng} disabled={!strokes.length}>
            <DownloadIcon /> {saved ? "Saved ✓" : "Save PNG"}
          </button>
        </div>
        <div className="submit-panel">
          <button type="button" className="submit-button" disabled={!strokes.length} onClick={() => setChecking(true)}>
            🤖 Guess my drawing
          </button>
        </div>
        {children}
      </aside>
    </section>
  );
}
