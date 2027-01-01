import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { DownloadIcon } from "./Icons";
import Toolbar from "./Toolbar";
import { createStroke, drawStroke } from "./drawingEngine";

const INITIAL_COLOR = "#263238";

const DrawingCanvas = forwardRef(function DrawingCanvas(
  {
    title = "Your drawing space",
    mode,
    fruit,
    onStrokeCountChange = () => { },
    initialStrokes = null,
    children,
  },
  ref,
) {
  const canvasRef = useRef(null);
  const strokesRef = useRef(Array.isArray(initialStrokes) ? initialStrokes : []);
  const redoRef = useRef([]);
  const activeStrokeRef = useRef(null);
  const [strokes, setStrokes] = useState(() => (Array.isArray(initialStrokes) ? initialStrokes : []));
  const [redoCount, setRedoCount] = useState(0);
  const [activeStroke, setActiveStroke] = useState(null);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(INITIAL_COLOR);
  const [customColor, setCustomColor] = useState(INITIAL_COLOR);
  const [brushSize, setBrushSize] = useState(6);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState(false);
  const [refHidden, setRefHidden] = useState(false);
  const toastTimer = useRef(null);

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

  const exportWhitePng = (type = "image/png", quality) => {
    const source = canvasRef.current;
    if (!source) return Promise.reject(new Error("Canvas not ready"));
    const out = document.createElement("canvas");
    out.width = source.width;
    out.height = source.height;
    const context = out.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, out.width, out.height);
    context.drawImage(source, 0, 0);
    return new Promise((resolve, reject) =>
      out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))), type, quality),
    );
  };

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    toBlob: (type, quality) => exportWhitePng(type, quality),
    getStrokeCount: () => strokesRef.current.length,
    getStrokes: () => strokesRef.current,
  }));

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

  const savePng = async () => {
    if (!strokesRef.current.length) return;
    try {
      const blob = await exportWhitePng("image/png");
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
    } catch {
      showToast("Could not save PNG");
    }
  };

  // Keyboard shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Y redo, P/B/C/M/H/R/G/S/E tools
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
      if (lower === "c") setTool("crayon");
      if (lower === "m") setTool("marker");
      if (lower === "h") setTool("highlighter");
      if (lower === "r") setTool("rainbow");
      if (lower === "g") setTool("glitter");
      if (lower === "s") setTool("spray");
      if (lower === "e") setTool("eraser");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="drawing-card studio-card" aria-label={title}>
      {/* LEFT: all drawing tools, no scrolling needed */}
      <aside className="studio-tools" aria-label="Drawing tools">
        <div className="sidebar-heading">
          <strong>Drawing tools</strong>
          <span>{strokes.length} {strokes.length === 1 ? "stroke" : "strokes"}</span>
        </div>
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
      </aside>

      {/* CENTER: the canvas */}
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
            <p>Draw your {fruit.name} here! Try colors, crayon, rainbow or glitter ✨</p>
          </div>
        )}
      </div>

      {/* RIGHT: fruit reference in the corner + allowance + submit/report */}
      <aside className="worker-side-panel" aria-label="Reference and submit">
        <div className="reference-corner">
          <div className="reference-corner-head">
            <strong>{mode === "practice" ? "Reference drawing" : "Your target"}</strong>
            {mode === "practice" && (
              <button
                type="button"
                className="reference-hide"
                onClick={() => setRefHidden((v) => !v)}
                aria-pressed={refHidden}
                title={refHidden ? "Show the reference drawing on the canvas" : "Hide the reference drawing on the canvas"}
              >
                {refHidden ? "Show" : "Hide"}
              </button>
            )}
          </div>

          {mode === "practice" ? (
            <div className={`reference-image is-real-photo${refHidden ? " is-hidden" : ""}`}>
              {refHidden ? (
                <span className="reference-hidden-note">🙈 Hidden — try drawing from memory!</span>
              ) : (
                <fruit.Art />
              )}
            </div>
          ) : (
            <div className={`challenge-target challenge-${mode}`}>
              <span aria-hidden="true">{mode === "test" ? "Draw from memory:" : "Surprise fruit:"}</span>
              <strong>{fruit.name}</strong>
              <small>{mode === "test" ? "Submit when done to see your level!" : "Have fun — submit to reveal your score!"}</small>
            </div>
          )}

          <div className="fruit-name-label">{fruit.name}</div>

          {mode === "practice" && fruit.steps?.length > 0 && !refHidden && (
            <ol className="fruit-mini-tips" aria-label={`How to draw ${fruit.name}`}>
              {fruit.steps.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ol>
          )}
        </div>

        {children}
      </aside>
    </section>
  );
});

export default DrawingCanvas;
